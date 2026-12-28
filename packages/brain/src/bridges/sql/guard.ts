import { parse } from "libpg-query";
import { isInScope, type ScopeEntry } from "../scope";
import type { RedactionMap } from "../redact";

/**
 * Checks SQL written by the AI before it runs. The query is parsed with
 * PostgreSQL's own parser, so there is no guessing with regular expressions.
 *
 *   - exactly one statement, and it must be a SELECT
 *   - only tables the user shared (never system tables)
 *   - only functions from a known-safe list
 *   - hidden columns can't be read, filtered on, or reached through "*"
 */

export class GuardError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GuardError";
  }
}

const SAFE_FUNCTIONS = new Set(
  `count sum avg min max stddev stddev_pop stddev_samp variance var_pop var_samp corr mode percentile_cont percentile_disc
  bool_and bool_or every string_agg array_agg json_agg jsonb_agg json_object_agg jsonb_object_agg
  row_number rank dense_rank percent_rank cume_dist ntile lag lead first_value last_value nth_value
  abs ceil ceiling floor round trunc mod power pow sqrt cbrt exp ln log log10 sign div greatest least random width_bucket
  lower upper initcap length char_length character_length octet_length substring substr left right trim btrim ltrim rtrim
  replace split_part strpos position overlay reverse concat concat_ws format translate starts_with ascii chr md5
  regexp_replace regexp_match regexp_matches regexp_count regexp_like regexp_substr regexp_split_to_array regexp_split_to_table
  to_char to_date to_timestamp to_number
  now current_date date date_trunc date_part date_bin extract age timezone make_date make_timestamp make_interval overlaps
  clock_timestamp statement_timestamp transaction_timestamp justify_days justify_hours justify_interval isfinite
  coalesce nullif num_nulls num_nonnulls
  array_length cardinality unnest array_to_string string_to_array array_position array_remove array_cat array_append
  json_build_object jsonb_build_object json_build_array jsonb_build_array to_json to_jsonb row_to_json
  json_array_length jsonb_array_length json_array_elements jsonb_array_elements json_array_elements_text
  jsonb_array_elements_text json_extract_path json_extract_path_text jsonb_extract_path jsonb_extract_path_text
  json_object_keys jsonb_object_keys json_typeof jsonb_typeof json_each jsonb_each json_each_text jsonb_each_text
  generate_series like_escape similar_to_escape similarity unaccent to_tsvector to_tsquery plainto_tsquery ts_rank
  upper_inc lower_inc isempty grouping`
    .split(/\s+/)
    .filter(Boolean)
);

export interface TableRef {
  schema: string;
  table: string;
}

export interface CheckedQuery {
  /** The single statement, without a trailing semicolon. */
  sql: string;
  tables: TableRef[];
}

export interface GuardOptions {
  scope?: ScopeEntry[];
  redactions?: RedactionMap;
}

const nameOf = (node: any): string => String(node?.String?.sval ?? "");

const isSystemName = (name: string) => /^pg_/i.test(name) || name.toLowerCase() === "information_schema";

export async function checkSql(input: unknown, opts: GuardOptions = {}): Promise<CheckedQuery> {
  if (typeof input !== "string" || !input.trim()) throw new GuardError("Write one SQL SELECT statement.");
  let tree: any;
  try {
    tree = await parse(input);
  } catch (err) {
    throw new GuardError(`SQL syntax error: ${err instanceof Error ? err.message : String(err)}`);
  }
  const statements: any[] = tree?.stmts ?? [];
  if (statements.length !== 1) throw new GuardError("Send exactly one SQL statement.");
  const root = statements[0].stmt;
  if (!root?.SelectStmt) throw new GuardError("Only SELECT queries are allowed. This connection is read-only.");

  const tables = new Map<string, TableRef>();
  const rowNames = new Set<string>(); // tables and aliases: "SELECT u FROM users u" returns whole rows
  const columns: string[][] = [];
  const looseNames: string[] = [];
  let hasStar = false;
  let hasNaturalJoin = false;

  const visit = (node: any, ctes: Set<string>): void => {
    if (Array.isArray(node)) {
      for (const item of node) visit(item, ctes);
      return;
    }
    if (!node || typeof node !== "object") return;

    if (node.intoClause) throw new GuardError("SELECT INTO is not allowed. This connection is read-only.");
    if (node.lockingClause) throw new GuardError("FOR UPDATE and FOR SHARE are not allowed. This connection is read-only.");

    let visible = ctes;
    if (node.withClause) {
      // WITH names hide real tables, but only from the point where they are defined
      const list: any[] = (node.withClause.ctes ?? []).map((c: any) => c.CommonTableExpr);
      visible = new Set(ctes);
      if (node.withClause.recursive) for (const c of list) visible.add(c.ctename);
      for (const c of list) {
        visit(c.ctequery, new Set(visible));
        visible.add(c.ctename);
        rowNames.add(c.ctename);
      }
    }

    for (const [key, value] of Object.entries<any>(node)) {
      if (key === "withClause") continue;
      if (key.endsWith("Stmt") && key !== "SelectStmt") {
        throw new GuardError("Only SELECT queries are allowed. This connection is read-only.");
      }
      if (key === "RangeVar") {
        rowNames.add(value.relname);
        if (value.catalogname) throw new GuardError("Queries can't use another database.");
        if (value.schemaname || !visible.has(value.relname)) {
          const ref = { schema: value.schemaname ?? "public", table: value.relname };
          tables.set(`${ref.schema}.${ref.table}`, ref);
        }
      } else if (key === "FuncCall") {
        const parts: string[] = (value.funcname ?? []).map(nameOf);
        const fn = parts[parts.length - 1];
        const builtIn = parts.length === 1 || (parts.length === 2 && parts[0] === "pg_catalog");
        if (!builtIn || !SAFE_FUNCTIONS.has(fn)) throw new GuardError(`The function ${parts.join(".")}() is not allowed.`);
      } else if (key === "ColumnRef") {
        const fields: any[] = value.fields ?? [];
        if (fields.some((f) => f.A_Star)) hasStar = true;
        columns.push(fields.filter((f) => !f.A_Star).map(nameOf));
      } else if (key === "A_Indirection") {
        for (const part of value.indirection ?? []) {
          if (part.A_Star) hasStar = true;
          else if (part.String) looseNames.push(nameOf(part));
        }
      } else if (key === "JoinExpr") {
        if (value.isNatural) hasNaturalJoin = true;
        looseNames.push(...(value.usingClause ?? []).map(nameOf));
      }
      if (key === "alias" && value?.aliasname) rowNames.add(value.aliasname);
      visit(value, visible);
    }
  };
  visit(root, new Set());

  for (const { schema, table } of tables.values()) {
    if (isSystemName(schema) || isSystemName(table)) throw new GuardError("System tables are not available.");
    if (!isInScope(opts.scope, schema, table)) throw new GuardError(`The table ${schema}.${table} isn't shared with this connection.`);
  }

  // Hidden columns of the tables this query touches
  const hidden = new Set<string>();
  for (const key of tables.keys()) for (const col of opts.redactions?.[key] ?? []) hidden.add(col);
  if (hidden.size > 0) {
    if (hasStar || hasNaturalJoin) {
      throw new GuardError(
        `Some columns are hidden for privacy (${[...hidden].join(", ")}). List the columns you need instead of using * or NATURAL JOIN.`
      );
    }
    for (const path of columns) {
      const last = path[path.length - 1];
      if (hidden.has(last)) throw new GuardError(`The column "${last}" is hidden for privacy.`);
      if (path.length === 1 && rowNames.has(last)) {
        throw new GuardError(`"${last}" would return whole rows, and some columns are hidden for privacy. List the columns you need.`);
      }
    }
    for (const name of looseNames) if (hidden.has(name)) throw new GuardError(`The column "${name}" is hidden for privacy.`);
  }

  // The parser reports positions in bytes
  const bytes = Buffer.from(input, "utf8");
  const start = statements[0].stmt_location ?? 0;
  const length = statements[0].stmt_len || bytes.length - start;
  return { sql: bytes.subarray(start, start + length).toString("utf8").trim(), tables: [...tables.values()] };
}
