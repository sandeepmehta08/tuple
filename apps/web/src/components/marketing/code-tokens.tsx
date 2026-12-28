import type { ReactNode } from "react";

/*
 * Minimal SQL highlighter for examples on marketing pages. It emits the kit
 * token classes, so it works in server and client components.
 */

const KEYWORDS = new Set(
  "SELECT FROM WHERE GROUP BY ORDER HAVING JOIN LEFT ON AS AND OR NOT IN IS NULL LIMIT DESC ASC DISTINCT BETWEEN INTERVAL WITH INSERT INTO DELETE UPDATE DROP TABLE".split(" "),
);

const TOKEN = /(--[^\n]*)|('(?:[^'\n])*')|(\b\d+(?:\.\d+)?\b)|([A-Za-z_]\w*)(?=\()|([A-Za-z_]\w*)/g;

export function highlightSql(code: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of code.matchAll(TOKEN)) {
    const [text, comment, str, num, call] = m;
    const start = m.index;
    if (start > last) out.push(code.slice(last, start));
    const cls = comment
      ? "tok-com"
      : str
        ? "tok-str"
        : num
          ? "tok-const"
          : KEYWORDS.has(text.toUpperCase())
            ? "tok-kw"
            : call
              ? "tok-fn"
              : "";
    out.push(cls ? <span key={start} className={cls}>{text}</span> : text);
    last = start + text.length;
  }
  if (last < code.length) out.push(code.slice(last));
  return out;
}
