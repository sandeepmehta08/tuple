import type { Client } from "pg";
import { isInScope, type ScopeEntry } from "../scope";

/** Reads which tables and columns a PostgreSQL database has. */

export interface TableSummary {
  name: string;
  /** Row count, or null for views. */
  count: number | null;
  type: "table" | "view";
}
export interface SourceDb {
  name: string;
  collections: TableSummary[];
}
export interface TableSchema {
  name: string;
  count: number | null;
  fields: Array<{ path: string; types: string[]; pct: number }>;
  /** e.g. "customer_id -> public.customers.id", so the AI knows how to join. */
  foreignKeys: string[];
}

const MAX_TABLES = 200;
/** Tables up to this size are counted exactly; bigger ones use PostgreSQL's estimate. */
const EXACT_COUNT_BYTES = 20 * 1024 * 1024;

export const quoteIdent = (name: string) => `"${name.replace(/"/g, '""')}"`;

/** Lists readable tables and views, grouped by schema. */
export async function listTables(client: Client): Promise<SourceDb[]> {
  const { rows } = await client.query(
    `SELECT n.nspname AS schema, c.relname AS name, c.relkind IN ('v', 'm') AS is_view,
            c.reltuples::float8 AS estimate,
            CASE WHEN c.relkind = 'r' THEN pg_relation_size(c.oid)::float8 END AS bytes
       FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE c.relkind IN ('r', 'p', 'v', 'm') AND NOT c.relispartition
        AND n.nspname !~ '^pg_' AND n.nspname <> 'information_schema'
        AND has_schema_privilege(n.oid, 'USAGE') AND has_table_privilege(c.oid, 'SELECT')
      ORDER BY n.nspname, c.relname LIMIT ${MAX_TABLES}`
  );
  const bySchema = new Map<string, TableSummary[]>();
  for (const r of rows) {
    let count: number | null = null;
    if (!r.is_view) {
      count = Math.max(0, Math.round(r.estimate));
      if (r.bytes !== null && r.bytes <= EXACT_COUNT_BYTES) {
        const exact = await client.query(`SELECT count(*)::float8 AS n FROM ${quoteIdent(r.schema)}.${quoteIdent(r.name)}`);
        count = exact.rows[0].n;
      }
    }
    if (!bySchema.has(r.schema)) bySchema.set(r.schema, []);
    bySchema.get(r.schema)!.push({ name: r.name, count, type: r.is_view ? "view" : "table" });
  }
  return [...bySchema].map(([name, collections]) => ({ name, collections }));
}

/** Simple type names shown to the user and the AI. */
export function simpleType(pgType: string): string {
  const t = pgType.toLowerCase();
  if (t.endsWith("[]")) return "array";
  if (/^(smallint|integer|bigint|numeric|real|double precision|money)/.test(t)) return "number";
  if (/^(date|timestamp|time)/.test(t)) return "date";
  if (t === "boolean") return "bool";
  if (t === "bytea") return "binary";
  if (t === "json" || t === "jsonb") return "json";
  if (t === "uuid") return "uuid";
  return "text";
}

/** Tables, columns and foreign keys for everything in scope. */
export async function readSchema(client: Client, scope?: ScopeEntry[]): Promise<Array<{ name: string; collections: TableSchema[] }>> {
  const sources = await listTables(client);
  const columns = await client.query(
    `SELECT n.nspname AS schema, c.relname AS "table", a.attname AS name, format_type(a.atttypid, a.atttypmod) AS type
       FROM pg_attribute a JOIN pg_class c ON c.oid = a.attrelid JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE a.attnum > 0 AND NOT a.attisdropped AND c.relkind IN ('r', 'p', 'v', 'm')
        AND n.nspname !~ '^pg_' AND n.nspname <> 'information_schema'
      ORDER BY a.attrelid, a.attnum`
  );
  const keys = await client.query(
    `SELECT n.nspname AS schema, c.relname AS "table", a.attname AS "column",
            fn.nspname AS to_schema, fc.relname AS to_table, fa.attname AS to_column
       FROM pg_constraint k
       JOIN pg_class c ON c.oid = k.conrelid JOIN pg_namespace n ON n.oid = c.relnamespace
       JOIN pg_class fc ON fc.oid = k.confrelid JOIN pg_namespace fn ON fn.oid = fc.relnamespace
       JOIN pg_attribute a ON a.attrelid = k.conrelid AND a.attnum = k.conkey[1]
       JOIN pg_attribute fa ON fa.attrelid = k.confrelid AND fa.attnum = k.confkey[1]
      WHERE k.contype = 'f' AND array_length(k.conkey, 1) = 1`
  );

  return sources
    .map((s) => ({
      name: s.name,
      collections: s.collections
        .filter((t) => isInScope(scope, s.name, t.name))
        .map((t) => ({
          name: t.name,
          count: t.count,
          fields: columns.rows
            .filter((c) => c.schema === s.name && c.table === t.name)
            .map((c) => ({ path: c.name, types: [simpleType(c.type)], pct: 100 })),
          foreignKeys: keys.rows
            .filter((k) => k.schema === s.name && k.table === t.name && isInScope(scope, k.to_schema, k.to_table))
            .map((k) => `${k.column} -> ${k.to_schema}.${k.to_table}.${k.to_column}`),
        })),
    }))
    .filter((s) => s.collections.length > 0);
}
