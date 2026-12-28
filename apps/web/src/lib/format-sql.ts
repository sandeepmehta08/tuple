/** Puts each main part of a one-line SQL query on its own line. Quoted text is left alone. */
export function formatSql(sql: string): string {
  if (sql.includes("\n")) return sql;
  return sql.replace(
    /('(?:[^']|'')*'|"(?:[^"]|"")*")|\s+(?=(?:FROM|WHERE|(?:(?:LEFT|RIGHT|FULL|INNER|CROSS)\s+(?:OUTER\s+)?)?JOIN|GROUP BY|HAVING|ORDER BY|LIMIT|UNION)\b)(?<!\b(?:LEFT|RIGHT|FULL|INNER|CROSS|OUTER)\s+)/gi,
    (match, quoted) => (quoted ? match : "\n"),
  );
}
