import type { Request, Response } from "express";
import { Chat, Connection } from "@tuple/models";
import {
  BridgeError,
  InvalidUrlError,
  UnsafeHostError,
  autoRedactions,
  createSampleBridge,
  cryptoService,
  describeSqlError,
  fetchSpreadsheetMeta,
  getServiceAccountEmail,
  isPostgresUri,
  isSheetsConfigured,
  parseSpreadsheetId,
  readSchema,
  scanConnection,
  testSheets,
  withSqlClient,
} from "@tuple/brain";
import type { ErrorCode } from "@tuple/contracts";
import { HttpError } from "../lib/httpError";

/**
 * Data connections: PostgreSQL databases and Google Sheets.
 *
 * In responses "db" is a PostgreSQL schema and "collections" are its tables.
 */

const userIdOf = (req: Request) => (req as any).user.id as string;

const NOT_SQL_URL = "That doesn't look like a PostgreSQL URL. It should start with postgresql:// or postgres://";
const DB_TIMEOUT = "The database took longer than 20 seconds to answer. Check its address and try again.";
const SYSTEM_READ_ONLY = "The sample database is read-only. You can rename or remove it, but not change what it shares.";

const TEST_BUDGET_MS = 20_000;

const iso = (d: unknown) => (d instanceof Date ? d.toISOString() : typeof d === "string" ? d : null);

/** Public shape of a connection: never includes the encrypted config. */
export function toPublic(conn: any) {
  const dbs = conn.schemaCache?.dbs ?? [];
  const sheetsCache = conn.sheetsCache;
  return {
    id: String(conn._id),
    _id: conn._id,
    name: conn.name,
    type: conn.type,
    isSystem: conn.isSystem === true,
    scope: conn.scope ?? [],
    redactedFields: conn.redactedFields ?? {},
    suggestions: conn.suggestions ?? [],
    status: conn.metadata?.status ?? "active",
    lastError: conn.metadata?.lastError ?? null,
    lastScannedAt: iso(conn.schemaCache?.scannedAt ?? (conn.type === "sheets" ? sheetsCache?.fetchedAt : null)),
    lastUsedAt: iso(conn.metadata?.lastUsedAt),
    stats: {
      databases: dbs.length,
      collections: dbs.reduce((n: number, d: any) => n + (d.collections?.length ?? 0), 0),
    },
    sheets:
      conn.type === "sheets" && sheetsCache
        ? {
            title: sheetsCache.title ?? "",
            tabs: (sheetsCache.tabs ?? []).map((t: any) => ({
              name: t.name,
              rows: t.rows ?? 0,
              cols: t.cols ?? 0,
              headers: t.headers ?? [],
            })),
          }
        : null,
    createdAt: conn.createdAt,
  };
}

/** Collection summary with counts and fields (no sample values) for the details drawer. */
function toSchemaSummary(conn: any) {
  return (conn.schemaCache?.dbs ?? []).map((d: any) => ({
    db: d.name,
    name: d.name,
    collections: (d.collections ?? []).map((c: any) => ({
      name: c.name,
      count: typeof c.count === "number" ? c.count : null,
      fields: (c.fields ?? []).map((f: any) => ({ path: f.path, types: f.types, pct: f.pct })),
    })),
  }));
}

/** Maps a brain BridgeError (Sheets) to an HttpError. */
function fromBridgeError(err: BridgeError): HttpError {
  return new HttpError(err.status, err.code as ErrorCode, err.message);
}

/** Maps a failed database connection to a 400 the user can act on. */
function fromSqlError(err: unknown): HttpError {
  if (err instanceof HttpError) return err;
  if (err instanceof UnsafeHostError) return new HttpError(400, "BRIDGE_BLOCKED_HOST", err.message);
  if (err instanceof InvalidUrlError) return new HttpError(400, "VALIDATION_FAILED", err.message);
  return new HttpError(400, "BRIDGE_UNREACHABLE", describeSqlError(err));
}

/** Rejects with a 400 once `ms` has passed, so a slow database can't hold the request. */
function withBudget<T>(work: Promise<T>, ms: number, message: string): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new HttpError(400, "BRIDGE_UNREACHABLE", message)), ms);
  });
  work.catch(() => {}); // the loser of the race must not become an unhandled rejection
  return Promise.race([work, timeout]).finally(() => clearTimeout(timer));
}

/** Lists the tables, and the columns that look sensitive so the user can review them. */
async function testSql(uri: string) {
  const schemas = await withSqlClient(uri, (client) => readSchema(client));
  const sensitive = Object.fromEntries(Object.entries(autoRedactions(schemas)).filter(([, columns]) => columns.length > 0));
  return {
    ok: true as const,
    type: "postgresql" as const,
    databases: schemas.map((s) => ({
      db: s.name,
      name: s.name,
      collections: s.collections.map((t) => ({ name: t.name, count: t.count, type: t.count === null ? ("view" as const) : ("table" as const) })),
    })),
    sensitive,
    defaultDb: "public",
  };
}

async function sheetsMetaOrThrow(config: string) {
  try {
    return await testSheets(config);
  } catch (err) {
    if (err instanceof BridgeError) throw fromBridgeError(err);
    throw err;
  }
}

/**
 * POST /connections/test
 * Connects without saving. PostgreSQL: schemas, tables and detected
 * sensitive columns. Sheets: spreadsheet title and tabs.
 */
export const testConnection = async (req: Request, res: Response) => {
  const { type, config } = req.body ?? {};
  if (typeof config !== "string" || !config.trim()) throw HttpError.badRequest("Connection URL is required");
  const value = config.trim();

  if (type === "sheets") {
    const result = await withBudget(sheetsMetaOrThrow(value), TEST_BUDGET_MS, "Google Sheets took too long to answer. Try again.");
    return res.json(result);
  }

  if (!isPostgresUri(value)) throw HttpError.badRequest(NOT_SQL_URL);
  try {
    res.json(await withBudget(testSql(value), TEST_BUDGET_MS, DB_TIMEOUT));
  } catch (err) {
    throw fromSqlError(err);
  }
};

/** POST /connections */
export const createConnection = async (req: Request, res: Response) => {
  const { name, type, config, scope, redactedFields } = req.body ?? {};
  const userId = userIdOf(req);
  const rawConfig = typeof config === "string" ? config.trim() : JSON.stringify(config);

  let sheetsCache: Record<string, unknown> | undefined;
  if (type === "postgresql") {
    // Check the URL before saving, so a broken connection never reaches the AI
    if (!isPostgresUri(rawConfig)) throw HttpError.badRequest(NOT_SQL_URL);
    try {
      await withBudget(withSqlClient(rawConfig, (client) => client.query("SELECT 1")), TEST_BUDGET_MS, DB_TIMEOUT);
    } catch (err) {
      throw fromSqlError(err);
    }
  } else {
    const meta = await withBudget(sheetsMetaOrThrow(rawConfig), TEST_BUDGET_MS, "Google Sheets took too long to answer. Try again.");
    sheetsCache = { title: meta.title, tabs: meta.tabs, fetchedAt: new Date() };
  }

  let connection: any;
  try {
    connection = await Connection.create({
      userId,
      name,
      type,
      config: cryptoService.encrypt(rawConfig),
      scope: type === "postgresql" && Array.isArray(scope) ? scope : [],
      redactedFields: type === "postgresql" && redactedFields && typeof redactedFields === "object" ? redactedFields : {},
      ...(sheetsCache && { sheetsCache }),
      metadata: { status: type === "postgresql" ? "scanning" : "active", ...(sheetsCache && { lastSynced: new Date() }) },
    });
  } catch (err: any) {
    if (err?.code === 11000) throw HttpError.conflict(`You already have a bridge named "${name}". Pick another name.`);
    throw err;
  }

  res.status(201).json({
    message: "Connection bridged successfully",
    id: String(connection._id),
    name: connection.name,
    type: connection.type,
    connection: toPublic(connection),
  });

  // Schema scan + suggestions run in the background; the UI polls GET /connections/:id
  if (type === "postgresql") {
    scanConnection(String(connection._id)).catch((err) =>
      console.error("[TUPLE API] Unexpected scan escape:", describeSqlError(err))
    );
  }
};

/** GET /connections */
export const getConnections = async (req: Request, res: Response) => {
  const connections = await Connection.find({ userId: userIdOf(req) }).select("-config").sort({ createdAt: -1 }).lean();
  res.json(connections.map(toPublic));
};

/** GET /connections/:id */
export const getConnection = async (req: Request, res: Response) => {
  const conn = await Connection.findOne({ _id: req.params.id, userId: userIdOf(req) }).select("-config").lean();
  if (!conn) throw HttpError.notFound("Connection not found");
  res.json({ ...toPublic(conn), schema: toSchemaSummary(conn) });
};

/**
 * PATCH /connections/:id
 * Rename, change scope, or edit hidden fields. Changing a database's
 * scope triggers a re-scan. System bridges can only be renamed.
 */
export const updateConnection = async (req: Request, res: Response) => {
  const userId = userIdOf(req);
  const { name, scope, redactedFields } = req.body ?? {};

  const conn: any = await Connection.findOne({ _id: req.params.id, userId }).select("-config").lean();
  if (!conn) throw HttpError.notFound("Connection not found");

  const scopeChanged = Array.isArray(scope) && JSON.stringify(scope) !== JSON.stringify(conn.scope ?? []);
  const redactionsGiven = redactedFields && typeof redactedFields === "object";
  if (conn.isSystem && (scopeChanged || redactionsGiven)) throw HttpError.forbidden(SYSTEM_READ_ONLY);

  const $set: Record<string, unknown> = {};
  const update: Record<string, unknown> = { $set };
  if (typeof name === "string" && name.trim()) $set.name = name.trim();
  if (redactionsGiven) {
    $set.redactedFields = redactedFields;
    update.$inc = { redactionsVersion: 1 };
  }
  const rescan = scopeChanged && conn.type === "postgresql";
  if (scopeChanged) $set.scope = scope;
  if (rescan) $set["metadata.status"] = "scanning";

  let updated: any = conn;
  if (Object.keys($set).length > 0) {
    try {
      updated = await Connection.findOneAndUpdate({ _id: conn._id, userId }, update, { new: true })
        .select("-config")
        .lean();
    } catch (err: any) {
      if (err?.code === 11000) throw HttpError.conflict(`You already have a bridge named "${name}".`);
      throw err;
    }
    if (!updated) throw HttpError.notFound("Connection not found");
  }

  res.json(toPublic(updated));

  if (rescan) scanConnection(String(conn._id)).catch(() => {});
};

/** Refetches a Sheets bridge's title and tabs into sheetsCache. Never throws. */
async function refreshSheets(id: unknown) {
  try {
    const conn: any = await Connection.findById(id);
    if (!conn) return;
    const spreadsheetId = parseSpreadsheetId(cryptoService.decrypt(conn.config));
    if (!spreadsheetId) throw new BridgeError("VALIDATION_FAILED", "This bridge doesn't have a valid Google Sheets link.");
    const meta = await fetchSpreadsheetMeta(spreadsheetId);
    await Connection.updateOne(
      { _id: conn._id },
      {
        $set: {
          sheetsCache: { title: meta.title, tabs: meta.tabs, fetchedAt: new Date() },
          "metadata.status": "active",
          "metadata.lastSynced": new Date(),
          "metadata.lastError": null,
        },
      }
    );
  } catch (err) {
    const message = err instanceof BridgeError ? err.message : "Couldn't refresh this spreadsheet. Try again.";
    await Connection.updateOne({ _id: id }, { $set: { "metadata.status": "error", "metadata.lastError": message } }).catch(() => {});
  }
}

/** POST /connections/:id/refresh: re-read the tables (PostgreSQL) or refetch tabs (Sheets) in the background. */
export const refreshConnection = async (req: Request, res: Response) => {
  const conn: any = await Connection.findOne({ _id: req.params.id, userId: userIdOf(req) }).select("-config").lean();
  if (!conn) throw HttpError.notFound("Connection not found");
  if (conn.isSystem) throw HttpError.forbidden("The sample bridge is refreshed automatically.");

  await Connection.updateOne({ _id: conn._id }, { $set: { "metadata.status": "scanning" } });
  res.status(202).json({ status: "scanning" });

  if (conn.type === "sheets") refreshSheets(conn._id);
  else scanConnection(String(conn._id)).catch(() => {});
};

/** DELETE /connections/:id. Sample connections belong to the user too, so they can be removed. */
export const deleteConnection = async (req: Request, res: Response) => {
  const userId = userIdOf(req);
  const connection: any = await Connection.findOneAndDelete({ _id: req.params.id, userId });
  if (!connection) throw HttpError.notFound("Connection not found");
  await Chat.updateMany({ userId }, { $pull: { bridgeIds: connection._id } });
  res.json({ message: "Connection removed successfully" });
};

/** GET /connections/sheets/service-account: the email users share sheets with. */
export const getSheetsServiceAccount = async (_req: Request, res: Response) => {
  const email = getServiceAccountEmail();
  res.json({ enabled: isSheetsConfigured(), email });
};

/** POST /connections/sample: adds the read-only sample bridge for this user. */
export const createSampleConnection = async (req: Request, res: Response) => {
  const userId = userIdOf(req);
  if (await Connection.exists({ userId, isSystem: true })) {
    throw HttpError.conflict("You already have the sample bridge.");
  }
  let conn: any;
  try {
    conn = await createSampleBridge(userId);
  } catch (err: any) {
    if (err?.code === 11000) throw HttpError.conflict("You already have a bridge with the sample bridge's name.");
    console.error("[TUPLE API] Sample bridge failed:", describeSqlError(err));
    throw new HttpError(503, "BRIDGE_UNREACHABLE", "The sample data isn't available right now. Try again in a minute.");
  }
  if (!conn) throw HttpError.notFound("Sample data isn't available on this server.");
  res.status(201).json({ connection: toPublic(conn) });
};
