import type { Faq } from "@/content/types";

/** Questions list. Native <details>, so every answer is in the page and works without JavaScript. */
export function PlainFaq({ items }: { items: Faq[] }) {
  return (
    <div className="min-w-0">
      {items.map((f, i) => (
        <details key={f.q} open={i === 0} className="faq-row">
          <summary className="text-[16px]">{f.q}</summary>
          <p className="max-w-[64ch] pb-4 text-[15px] leading-[1.55] text-tx-tertiary">{f.a}</p>
        </details>
      ))}
    </div>
  );
}
