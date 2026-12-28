import net from "net";
import { Client, types as pgTypes, type ClientConfig } from "pg";
import { UnsafeHostError, privateHostsAllowed, resolvePublicHost } from "../net/ssrf";

/**
 * Opens one short-lived PostgreSQL connection, runs some work and closes it.
 *
 * The host is resolved and checked once, then we connect to that exact IP, so
 * a hostname can't point somewhere private after the check.
 */

export const QUERY_TIMEOUT_MS = 10_000;
const CONNECT_TIMEOUT_MS = 8_000;

export interface ConnectOptions {
  /** The shared sample database is configured by the server owner, so its host is trusted. */
  system?: boolean;
}

export class InvalidUrlError extends Error {
  constructor() {
    super("That doesn't look like a PostgreSQL URL. It should look like postgresql://user:password@host:5432/database");
    this.name = "InvalidUrlError";
  }
}

export interface ParsedUrl {
  user: string;
  password: string;
  host: string;
  port: number;
  database: string;
  sslmode: string | null;
}

/** Reads only the parts we use. Other URL parameters (host=, options=...) are ignored on purpose. */
export function parsePostgresUrl(uri: string): ParsedUrl {
  try {
    const url = new URL(uri.trim());
    if (!/^postgres(ql)?:$/.test(url.protocol) || !url.hostname) throw new InvalidUrlError();
    const user = decodeURIComponent(url.username);
    if (!user) throw new InvalidUrlError();
    return {
      user,
      password: decodeURIComponent(url.password),
      host: decodeURIComponent(url.hostname).replace(/^\[|\]$/g, ""),
      port: url.port ? Number(url.port) : 5432,
      database: decodeURIComponent(url.pathname.slice(1)) || user,
      sslmode: url.searchParams.get("sslmode"),
    };
  } catch {
    throw new InvalidUrlError();
  }
}

/** Numbers as numbers when that is exact, dates as text, binary as a placeholder. */
const toNumber = (text: string) => {
  const n = Number(text);
  const digits = text.replace(/[^0-9]/g, "").length;
  return Number.isFinite(n) && digits <= 15 ? n : text;
};
const PARSERS: Record<number, (text: string) => unknown> = {
  20: toNumber, // bigint
  1700: toNumber, // numeric
  17: () => "[binary]", // bytea
  1082: String, // date
  1114: String, // timestamp
  1184: String, // timestamptz
  1186: String, // interval
};
const types = {
  getTypeParser: (oid: number, format?: any) => PARSERS[oid] ?? pgTypes.getTypeParser(oid, format),
};

function sslFor(url: ParsedUrl, localAllowed: boolean): ClientConfig["ssl"] {
  if (url.sslmode === "disable") return false;
  if (!url.sslmode && localAllowed && ["localhost", "127.0.0.1", "::1"].includes(url.host)) return false;
  const servername = net.isIP(url.host) ? undefined : url.host;
  // Like psql: "require" encrypts, "verify-full" also checks the certificate
  const verify = url.sslmode === "verify-full" || url.sslmode === "verify-ca";
  return { rejectUnauthorized: verify, ...(servername && { servername }) };
}

export async function withSqlClient<T>(uri: string, fn: (client: Client) => Promise<T>, opts: ConnectOptions = {}): Promise<T> {
  const url = parsePostgresUrl(uri);
  const trusted = opts.system === true || privateHostsAllowed();
  const host = trusted ? url.host : await resolvePublicHost(url.host);

  const client = new Client({
    user: url.user,
    password: url.password,
    host,
    port: url.port,
    database: url.database,
    ssl: sslFor(url, trusted),
    connectionTimeoutMillis: CONNECT_TIMEOUT_MS,
    query_timeout: QUERY_TIMEOUT_MS + 5_000,
    application_name: "sql-chat",
    types,
  });
  client.on("error", () => {}); // a dropped connection also rejects the running query
  try {
    await client.connect();
    return await fn(client);
  } finally {
    await client.end().catch(() => {});
  }
}

/** Runs fn in a read-only transaction with a time limit, then rolls it back. */
export async function readOnly<T>(client: Client, fn: () => Promise<T>): Promise<T> {
  await client.query("BEGIN TRANSACTION READ ONLY");
  try {
    await client.query(`SET LOCAL statement_timeout = ${QUERY_TIMEOUT_MS}`);
    await client.query("SET LOCAL search_path = public");
    return await fn();
  } finally {
    await client.query("ROLLBACK").catch(() => {});
  }
}

export { UnsafeHostError };
