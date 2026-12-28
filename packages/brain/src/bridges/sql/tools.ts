import mongoose from "mongoose";
import { Connection } from "@tuple/models";
import { cryptoService } from "../../utils/crypto";
import type { ToolContext } from "../../tools/types";
import { redactValue, redactionKey, type RedactionMap } from "../redact";
import { toPlain } from "../rows";
import { isInScope, type ScopeEntry } from "../scope";
import { capRowsToBytes, recordDataQuery } from "../shared";
import { readOnly, withSqlClient } from "./connection";
import { describeSqlError } from "./errors";
import { GuardError, checkSql } from "./guard";
import { quoteIdent } from "./schema";

/** The two tools the AI can use on a SQL database: look at a table, and run a SELECT. */

export const MAX_ROWS = 100;
const MAX_RESULT_BYTES = 50 * 1024;

interface SqlBridge {
  name: string;
  uri: string;
  isSystem: boolean;
  scope: ScopeEntry[];
  redactions: RedactionMap;
  schemas: any[];
}

/** Loads a connection the current user owns and has enabled in this chat. */
async function loadBridge(ctx: ToolContext, connectionId: unknown): Promise<SqlBridge> {
  if (typeof connectionId !== "string" || !mongoose.isValidObjectId(connectionId)) {
    throw new GuardError("Unknown connectionId. Use one of the connectionIds listed under AVAILABLE DATA.");
  }
  if (ctx.allowedConnectionIds?.length && !ctx.allowedConnectionIds.includes(connectionId)) {
    throw new GuardError("That connection isn't enabled for this chat.");
  }
  const conn: any = await Connection.findOne({ _id: connectionId, userId: ctx.userId });
  if (!conn) throw new GuardError("Connection not found.");
  if (conn.type !== "postgresql") throw new GuardError("That connection is not a SQL database.");
  Connection.updateOne({ _id: conn._id }, { $set: { "metadata.lastUsedAt": new Date() } }).catch(() => {});
  return {
    name: conn.name,
    uri: cryptoService.decrypt(conn.config),
    isSystem: conn.isSystem === true,
    scope: (conn.scope ?? []).map((s: any) => ({ db: s.db, collections: s.collections ?? ["*"] })),
    redactions: conn.redactedFields ?? {},
    schemas: conn.schemaCache?.dbs ?? [],
  };
}

const errorText = (err: unknown) => (err instanceof GuardError ? err.message : describeSqlError(err));

/** Gives repeated column names a suffix, so "a.id, b.id" doesn't lose a value. */
export function uniqueNames(names: string[]): string[] {
  const used = new Set<string>();
  return names.map((name) => {
    let unique = name;
    for (let i = 2; used.has(unique); i++) unique = `${name}_${i}`;
    used.add(unique);
    return unique;
  });
}

export async function sql_describe(args: any, ctx: ToolContext) {
  try {
    const bridge = await loadBridge(ctx, args?.connectionId);
    const [schema, table] = String(args?.table ?? "").includes(".")
      ? String(args.table).split(".", 2)
      : ["public", String(args?.table ?? "")];

    if (!table) {
      return {
        success: true,
        tables: bridge.schemas.flatMap((s: any) =>
          s.collections
            .filter((t: any) => isInScope(bridge.scope, s.name, t.name))
            .map((t: any) => ({ table: `${s.name}.${t.name}`, rows: t.count }))
        ),
      };
    }
    const found = bridge.schemas.find((s: any) => s.name === schema)?.collections.find((t: any) => t.name === table);
    if (!found || !isInScope(bridge.scope, schema, table)) throw new GuardError(`There is no shared table called ${schema}.${table}.`);

    ctx.onStatus?.(`Looking at ${schema}.${table}...`);
    const hiddenColumns = bridge.redactions[redactionKey(schema, table)] ?? [];
    const visible = found.fields.filter((f: any) => !hiddenColumns.includes(f.path));
    const columns = visible.map((f: any) => quoteIdent(f.path)).join(", ");
    const sampleRows = columns
      ? await withSqlClient(
          bridge.uri,
          (client) =>
            readOnly(client, async () => {
              const res = await client.query(`SELECT ${columns} FROM ${quoteIdent(schema)}.${quoteIdent(table)} LIMIT 3`);
              return res.rows.map((r) => toPlain(r));
            }),
          { system: bridge.isSystem }
        )
      : [];
    return {
      success: true,
      table: `${schema}.${table}`,
      rows: found.count,
      columns: visible.map((f: any) => ({ name: f.path, type: f.types?.[0] })),
      foreignKeys: found.foreignKeys ?? [],
      hiddenColumns,
      sampleRows,
    };
  } catch (err) {
    return { success: false, error: errorText(err) };
  }
}

export async function sql_query(args: any, ctx: ToolContext) {
  const started = Date.now();
  let bridge: SqlBridge | undefined;
  let schema = "public";
  let tables = "query";
  try {
    bridge = await loadBridge(ctx, args?.connectionId);
    const { redactions, scope, uri, isSystem } = bridge;
    const checked = await checkSql(args?.sql, { scope, redactions });
    if (checked.tables.length > 0) {
      schema = checked.tables[0].schema;
      tables = checked.tables.map((t) => (t.schema === schema ? t.table : `${t.schema}.${t.table}`)).join(", ");
    }
    ctx.onStatus?.(`Querying ${tables}...`);
    if (ctx.signal?.aborted) throw new GuardError("Stopped.");

    // A cursor fetches only the rows we need, however many the query matches
    const { names, values } = await withSqlClient(
      uri,
      (client) =>
        readOnly(client, async () => {
          await client.query(`DECLARE result NO SCROLL CURSOR FOR ${checked.sql}`);
          const res = await client.query({ text: `FETCH ${MAX_ROWS + 1} FROM result`, rowMode: "array" });
          return { names: uniqueNames(res.fields.map((f) => f.name)), values: res.rows as unknown[][] };
        }),
      { system: isSystem }
    );

    const hidden = new Set(checked.tables.flatMap((t) => redactions[redactionKey(t.schema, t.table)] ?? []));
    const all = values.slice(0, MAX_ROWS).map((v) => Object.fromEntries(names.map((n, i) => [n, toPlain(v[i])])));
    const capped = capRowsToBytes(redactValue(all, hidden), MAX_RESULT_BYTES);
    const truncated = capped.truncated || values.length > MAX_ROWS;

    const citation = recordDataQuery(
      ctx,
      {
        tool: "sql_query",
        connectionName: bridge.name,
        db: schema,
        collection: tables,
        query: checked.sql,
        rowCount: capped.rows.length,
        truncated,
        durationMs: Date.now() - started,
      },
      capped.rows
    );
    return {
      success: true,
      rows: capped.rows,
      returned: capped.rows.length,
      truncated,
      ...(citation !== undefined && { citation }),
    };
  } catch (err) {
    const error = errorText(err);
    if (bridge) {
      recordDataQuery(ctx, {
        tool: "sql_query",
        connectionName: bridge.name,
        db: schema,
        collection: tables,
        query: String(args?.sql ?? ""),
        rowCount: 0,
        truncated: false,
        durationMs: Date.now() - started,
        error,
      });
    }
    return { success: false, error };
  }
}

export const SQL_TOOLS = { sql_describe, sql_query };

const connectionId = { type: "STRING", description: "The connectionId of the SQL database (from AVAILABLE DATA)." };

export const SQL_TOOL_DECLARATIONS = [
  {
    name: "sql_describe",
    description:
      "Shows one table's columns, foreign keys and 3 sample rows. Leave out table to list every table. Use it when you need to see what values look like.",
    parameters: {
      type: "OBJECT",
      properties: { connectionId, table: { type: "STRING", description: "Table name, e.g. orders or sales.orders." } },
      required: ["connectionId"],
    },
  },
  {
    name: "sql_query",
    description: `Runs one read-only PostgreSQL SELECT statement and returns at most ${MAX_ROWS} rows. Use it for every question about the data.`,
    parameters: {
      type: "OBJECT",
      properties: {
        connectionId,
        sql: { type: "STRING", description: "One PostgreSQL SELECT statement, with clear column aliases." },
      },
      required: ["connectionId", "sql"],
    },
  },
];
