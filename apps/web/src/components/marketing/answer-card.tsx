"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";

/* Home page example: one answer you can view as a chart, as rows or as SQL. */

const ROWS = [
  { product: "Canvas tote", orders: 2061, revenue: 412300 },
  { product: "Steel bottle", orders: 1276, revenue: 318900 },
  { product: "Desk lamp", orders: 409, revenue: 204500 },
  { product: "Notebook set", orders: 741, revenue: 148200 },
  { product: "Phone stand", orders: 580, revenue: 115900 },
];
const MAX = ROWS[0]!.revenue;
const num = (n: number) => n.toLocaleString("en-US");

const SQL = `SELECT product, COUNT(*) AS orders,
       SUM(amount) AS revenue
FROM orders
WHERE created_at >= '2026-07-01'
  AND created_at < '2026-10-01'
GROUP BY product
ORDER BY revenue DESC
LIMIT 100;`;

const VIEWS = ["Chart", "Rows", "SQL"] as const;

export function AnswerCard() {
  const [view, setView] = useState<(typeof VIEWS)[number]>("Chart");
  return (
    <div className="min-w-0 rounded-card bg-sf-white shadow-[0_1px_2px_rgba(18,22,26,.05),0_20px_44px_-24px_rgba(18,22,26,.22)]">
      <div className="flex flex-wrap justify-between gap-x-5 gap-y-1 px-5 pt-5 md:px-6">
        <span className="text-[15px] text-tx-tertiary">Which products drove revenue last quarter?</span>
        <span className="text-[13px] text-tx-muted">Example data</span>
      </div>
      <div className="flex flex-col gap-2.5 px-5 pb-5 pt-2 md:px-6">
        <p className="text-[19px] font-semibold leading-[1.25] tracking-[-0.025em]">Three products drove 78% of Q3 revenue.</p>
        <div className="flex gap-1" role="group" aria-label="Show the answer as">
          {VIEWS.map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={view === v}
              onClick={() => setView(v)}
              className={cn(
                "min-h-10 border-b-2 px-3 text-[14px] transition-colors max-md:min-h-11 font-medium",
                view === v ? "border-indigo-600" : "border-transparent hover:border-st",
              )}
            >
              {v}
            </button>
          ))}
        </div>
        <div className="flex min-h-[214px] text-[14px] flex-col justify-center">
          {view === "Chart" ? (
            <div
              role="img"
              aria-label={`Bar chart of Q3 revenue in rupees: ${ROWS.map((r) => `${r.product} ${num(r.revenue)}`).join(", ")}`}
              className="flex flex-col gap-2.5"
            >
              {ROWS.map((r, i) => (
                <div key={r.product} className="grid grid-cols-[minmax(92px,120px)_minmax(0,1fr)_82px] items-center gap-3">
                  <span>{r.product}</span>
                  <span
                    className={cn("grow block h-7 rounded-[2px]", i < 3 ? "bg-indigo-600" : "bg-sky-400")}
                    style={{ width: `${(r.revenue / MAX) * 100}%`, ["--i" as string]: i }}
                  />
                  <span className="text-right font-mono text-[13px]">₹{num(r.revenue)}</span>
                </div>
              ))}
            </div>
          ) : view === "Rows" ? (
            <table className="w-full text-[14px]">
              <thead>
                <tr className="text-tx-tertiary">
                  <th scope="col" className="px-3 py-2 text-left font-medium">product</th>
                  <th scope="col" className="px-3 py-2 text-right font-medium">orders</th>
                  <th scope="col" className="px-3 py-2 text-right font-medium">revenue</th>
                </tr>
              </thead>
              <tbody>
                {ROWS.map((r) => (
                  <tr key={r.product} className="border-b border-st last:border-b-0">
                    <th scope="row" className="px-3 py-2 text-left font-normal">{r.product}</th>
                    <td className="px-3 py-2 text-right font-mono">{num(r.orders)}</td>
                    <td className="px-3 py-2 text-right font-mono">₹{num(r.revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <pre className="m-0 overflow-x-auto rounded-md bg-ink p-4 font-mono text-[13px] leading-[1.5] text-sky-100" tabIndex={0}>
              {SQL.split(/\b(SELECT|COUNT|SUM|AS|FROM|WHERE|AND|GROUP BY|ORDER BY|DESC|LIMIT)\b/).map((t, i) =>
                i % 2 ? <span key={i} className="text-[#ff9a6b]">{t}</span> : t,
              )}
            </pre>
          )}
        </div>
      </div>
    </div>
  );
}
