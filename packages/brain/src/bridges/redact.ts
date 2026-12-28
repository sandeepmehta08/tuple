/**
 * Privacy layer: columns whose names look sensitive are hidden from the AI.
 * They are stored per "schema.table" as column names, and the user can edit them.
 */

/** Any of these tokens marks a field as sensitive. */
const SENSITIVE_TOKENS = new Set(["password", "passwd", "pwd", "secret", "jwt", "ssn", "cvv", "cvc", "otp", "salt"]);
/** "token" / "hash" / "key" are only sensitive after one of these, e.g. apiKey, accessToken. */
const CREDENTIAL_SUFFIXES = new Set(["token", "hash", "key"]);
const CREDENTIAL_PREFIXES = new Set(["api", "private", "secret", "access", "refresh", "auth", "session"]);
/** Token pairs that are sensitive together, e.g. cardNumber, credit_card. */
const SENSITIVE_PAIRS: Array<[string, string]> = [
  ["card", "number"],
  ["credit", "card"],
  ["client", "secret"],
];
/** Fields holding only these types can't carry a secret worth hiding. */
const HARMLESS_TYPES = new Set(["bool", "number", "date"]);

/**
 * Splits a field name into lowercase word tokens on camelCase, snake_case,
 * kebab-case, dots and digits: "apiKey2" -> ["api", "key"].
 */
export function tokenizeFieldName(name: string): string[] {
  return name
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
    .split(/[^a-zA-Z]+/)
    .filter(Boolean)
    .map((t) => t.toLowerCase());
}

/** Whether a single field name looks like it holds a credential or personal secret. */
export function isSensitiveFieldName(name: string): boolean {
  const tokens = tokenizeFieldName(name);
  if (tokens.some((t) => SENSITIVE_TOKENS.has(t))) return true;
  const last = tokens.length - 1;
  if (last >= 1 && CREDENTIAL_SUFFIXES.has(tokens[last]) && CREDENTIAL_PREFIXES.has(tokens[last - 1])) return true;
  const set = new Set(tokens);
  return SENSITIVE_PAIRS.some(([a, b]) => set.has(a) && set.has(b));
}

export type RedactionMap = Record<string, string[]>;

export const redactionKey = (schema: string, table: string) => `${schema}.${table}`;

export const leafOf = (path: string) => path.split(".").pop() ?? path;

/** Picks field paths that look sensitive, or hold binary data. */
export function detectSensitiveFields(fields: Array<{ path: string; types: string[] }>): string[] {
  return fields
    .filter((f) => {
      const types = f.types ?? [];
      if (types.includes("binary")) return true;
      const meaningful = types.filter((t) => t !== "null");
      if (meaningful.length > 0 && meaningful.every((t) => HARMLESS_TYPES.has(t))) return false;
      return isSensitiveFieldName(leafOf(f.path));
    })
    .map((f) => f.path);
}

/** Removes hidden fields at any depth. Input is expected to be plain JSON. */
export function redactValue<T>(value: T, hidden: Set<string>): T {
  if (hidden.size === 0 || value === null || typeof value !== "object") return value;
  if (Array.isArray(value)) return value.map((v) => redactValue(v, hidden)) as any;
  const out: Record<string, any> = {};
  for (const [k, v] of Object.entries(value as Record<string, any>)) {
    if (hidden.has(k)) continue;
    out[k] = redactValue(v, hidden);
  }
  return out as T;
}
