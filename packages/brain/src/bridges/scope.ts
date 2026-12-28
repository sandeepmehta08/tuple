/** Which schemas and tables a bridge may use. An empty scope means every table. */
export interface ScopeEntry {
  /** PostgreSQL schema, e.g. "public". */
  db: string;
  /** Table names, or ["*"] for all of them. */
  collections: string[];
}

export function isInScope(scope: ScopeEntry[] | undefined, schema: string, table?: string): boolean {
  if (!scope || scope.length === 0) return true;
  const entries = scope.filter((s) => s.db === schema);
  if (table === undefined) return entries.length > 0;
  return entries.some((s) => s.collections.includes("*") || s.collections.includes(table));
}
