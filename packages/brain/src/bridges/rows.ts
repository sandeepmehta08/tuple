/** Helpers for turning database values into plain JSON and simple tables. */

const MAX_STRING_CHARS = 500;
const MAX_ARRAY_ITEMS = 50;

/** Makes a value safe to send as JSON, shortening long text and huge arrays. */
export function toPlain(value: any, depth = 0): any {
  if (value === null || value === undefined) return value ?? null;
  if (value instanceof Date) return value.toISOString();

  if (typeof value === "string") {
    return value.length > MAX_STRING_CHARS ? value.slice(0, MAX_STRING_CHARS) + "…" : value;
  }
  if (typeof value !== "object") return value;

  if (depth > 6) return "[nested]";

  if (Array.isArray(value)) {
    const isVector = value.length > 64 && value.every((v) => typeof v === "number");
    if (isVector) return `[vector: ${value.length} dims]`;
    const items = value.slice(0, MAX_ARRAY_ITEMS).map((v) => toPlain(v, depth + 1));
    if (value.length > MAX_ARRAY_ITEMS) items.push(`…${value.length - MAX_ARRAY_ITEMS} more`);
    return items;
  }

  const out: Record<string, any> = {};
  for (const [k, v] of Object.entries(value)) out[k] = toPlain(v, depth + 1);
  return out;
}

/**
 * Flattens result rows into a table: nested objects become dot-keys
 * ("address.city"), arrays become comma-joined text.
 */
export function rowsToTable(
  rows: Array<Record<string, any>>,
  maxRows = 100,
  maxColumns = 12
): { columns: string[]; rows: Array<Record<string, string | number>> } {
  const flatRows = rows.slice(0, maxRows).map((r) => flattenRow(r));
  const columns: string[] = [];
  for (const r of flatRows.slice(0, 50)) {
    for (const k of Object.keys(r)) {
      if (!columns.includes(k) && columns.length < maxColumns) columns.push(k);
    }
  }
  return { columns, rows: flatRows };
}

function flattenRow(row: Record<string, any>, prefix = "", out: Record<string, string | number> = {}, depth = 0) {
  for (const [k, v] of Object.entries(row ?? {})) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v === null || v === undefined) {
      out[key] = "";
    } else if (Array.isArray(v)) {
      const text = v.map((x) => (typeof x === "object" && x !== null ? JSON.stringify(x) : String(x))).join(", ");
      out[key] = text.length > 120 ? text.slice(0, 120) + "…" : text;
    } else if (typeof v === "object" && depth < 1) {
      flattenRow(v, key, out, depth + 1);
    } else if (typeof v === "object") {
      out[key] = JSON.stringify(v).slice(0, 120);
    } else if (typeof v === "number") {
      out[key] = v;
    } else {
      out[key] = String(v);
    }
  }
  return out;
}
