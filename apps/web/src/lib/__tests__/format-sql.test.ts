import { describe, expect, it } from "vitest";
import { formatSql } from "../format-sql";

describe("formatSql", () => {
  it("breaks a one-line query at its main parts", () => {
    expect(formatSql("SELECT c.name, COUNT(*) FROM orders o LEFT JOIN customers c ON c.id = o.customer_id GROUP BY c.name LIMIT 5")).toBe(
      "SELECT c.name, COUNT(*)\nFROM orders o\nLEFT JOIN customers c ON c.id = o.customer_id\nGROUP BY c.name\nLIMIT 5",
    );
  });
  it("never changes quoted text or queries that already have lines", () => {
    expect(formatSql("SELECT 'sent from here' AS a FROM t")).toBe("SELECT 'sent from here' AS a\nFROM t");
    expect(formatSql("SELECT 1\nFROM t WHERE x")).toBe("SELECT 1\nFROM t WHERE x");
  });
});
