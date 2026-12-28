import { CtaBand } from "@/components/marketing/cta-band";
import { PlainFaq } from "@/components/marketing/plain-faq";
import { JsonLd } from "@/components/seo/JsonLd";
import { ButtonLink } from "@/components/ui/button";
import { getFaqGroup } from "@/content/data/faqs";
import { DEMO } from "@/content/nav";
import { cn } from "@/lib/cn";
import { breadcrumbList, graph } from "@/lib/jsonld";
import { breadcrumbsFor, getPage } from "@/lib/registry";
import { pageMetadata } from "@/lib/seo";
import { FACTS, SIGNUP, shipped } from "@/lib/site";

const PATH = "/security";
export const metadata = pageMetadata(PATH);

const CARDS = [
  {
    title: "What the AI sees",
    lead: "Only what it needs",
    mark: "+",
    items: [
      "Your question and that chat",
      "Table and column names, with a few example rows",
      `The rows a query returns, up to ${FACTS.maxRowsPerQuery}`,
      "Passages from documents you upload",
    ],
  },
  {
    title: "What it never sees",
    lead: "Kept out of reach",
    mark: "×",
    items: [
      "Your connection string",
      "Hidden fields such as passwords and tokens",
      "Tables you did not share",
      "Files and other binary columns",
    ],
  },
];

/* The real order of checks in packages/brain/src/bridges/sql/tools.ts. */
const CHECKS = [
  { title: "Owner", body: "The connection must belong to your account." },
  { title: "Tables", body: "Every table in the query must be one you shared. System tables are always refused." },
  { title: "Guard", body: "PostgreSQL's own parser reads it. It must be a single SELECT that uses only safe functions." },
  { title: "Run", body: `It runs in a read-only transaction, for at most ${FACTS.queryTimeoutS} seconds and ${FACTS.maxRowsPerQuery} rows.` },
  { title: "Hide", body: "Hidden columns are removed from every row before the AI sees them." },
  { title: "Trim", body: `The result is cut to ${FACTS.maxResultKb} KB.` },
  { title: "Show", body: "The query is saved with the answer, so you can read and copy it." },
];

const STORED = [
  { title: "Your tables are not copied", body: "Tuple keeps table and column names, types and row counts, and runs queries when you ask." },
  { title: "Connection strings are encrypted", body: "They use AES-256-GCM and are decrypted only when a query runs." },
  {
    title: "Your AI key stays masked",
    body: `${shipped.byokKeyEncrypted ? "It is encrypted before it is stored." : "It is used only for your own questions."} Remove it at any time.`,
  },
  { title: "Answers stay in your chats", body: "Charts, rows and queries are saved with the chat until you delete it." },
];

const YOUR_PART = [
  { title: "Use a read-only database user", body: "It is a second lock that does not depend on Tuple." },
  { title: "Limit network access", body: "Use your provider's IP allow list if it has one." },
  { title: "Share only what you need", body: "Pick the fewest tables, and check the hidden fields." },
];

function Points({ title, items }: { title: string; items: { title: string; body: string }[] }) {
  return (
    <div className="flex flex-col gap-5">
      <h3 className="text-[15px] font-medium text-[#ff9a6b]">{title}</h3>
      <ul className="m-0 flex list-none flex-col gap-5 p-0">
        {items.map((p) => (
          <li key={p.title} className="reveal">
            <p className="text-[16px] font-semibold">{p.title}</p>
            <p className="mt-0.5 max-w-[52ch] text-[15px] leading-[1.5] text-sky-300">{p.body}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function SecurityPage() {
  const h1 = (getPage(PATH)?.h1 ?? "Read-only AI access to your database").replace(/\n/g, " ");
  const faqs = getFaqGroup("security")?.items ?? [];
  return (
    <>
      <JsonLd data={graph(breadcrumbList(breadcrumbsFor(PATH)))} />

      <section className="screen tex">
        <div className="wrap flex flex-col gap-10">
          <div className="grid items-center gap-x-16 gap-y-9 lg:grid-cols-[1fr_1.75fr]">
            <div className="rise flex flex-col gap-4">
              <h1 className="h-screen-title">{h1}</h1>
              <p className="max-w-[40ch] text-[16px] leading-[1.55] text-tx-tertiary">
                Tuple can read the tables you share. It can never change them.
              </p>
              <div className="flex flex-wrap gap-2.5">
                <ButtonLink href={SIGNUP} size="lg">
                  Start free
                </ButtonLink>
                <ButtonLink href={DEMO} variant="soft" size="lg">
                  Try the demo
                </ButtonLink>
              </div>
            </div>
            <div className="grid gap-5 md:grid-cols-2">
              {CARDS.map((c, i) => (
                <div
                  key={c.title}
                  className={cn(
                    "rise flex flex-col gap-3 rounded-card p-6 [--i:2]",
                    i ? "bg-ink text-white" : "bg-sf-white shadow-[0_1px_2px_rgba(18,22,26,.05),0_20px_44px_-24px_rgba(18,22,26,.28)]",
                  )}
                >
                  <h2 className={cn("text-[15px] font-medium", i ? "text-sky-300" : "text-tx-tertiary")}>{c.title}</h2>
                  <p className="text-[24px] font-semibold leading-[1.15] tracking-[-0.035em]">{c.lead}</p>
                  <ul className="m-0 list-none p-0 text-[15px] leading-[1.4]">
                    {c.items.map((item) => (
                      <li key={item} className="flex gap-2.5 py-1.5">
                        <span aria-hidden="true" className={cn("font-mono", i ? "text-[#ff9a6b]" : "text-indigo-600")}>
                          {c.mark}
                        </span>
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
          <p className="text-[14px] leading-[1.5] text-tx-tertiary">
            On every query: one SELECT only, up to {FACTS.maxRowsPerQuery} rows, and a {FACTS.queryTimeoutS}-second limit.
          </p>
        </div>
      </section>

      <section className="screen bg-sf-white" aria-labelledby="checks-title">
        <div className="wrap grid gap-x-16 gap-y-7 lg:grid-cols-[1fr_1.75fr]">
          <div className="flex flex-col gap-4">
            <h2 id="checks-title" className="h-screen-title h-screen-title--sm">
              How every query is checked
            </h2>
            <p className="max-w-[40ch] text-[16px] leading-[1.55] text-tx-tertiary">
              Seven steps, in this order. If a check fails, the query does not run.
            </p>
          </div>
          <ol className="m-0 list-none p-0 text-[15px] leading-[1.5]">
            {CHECKS.map((c, i) => (
              <li key={c.title} className="reveal grid grid-cols-[34px_1fr] gap-x-3 py-2.5 sm:grid-cols-[34px_72px_1fr]">
                <span aria-hidden="true" className="font-mono text-indigo-600">
                  ({i + 1})
                </span>
                <span className="font-semibold">{c.title}</span>
                <span className="text-tx-tertiary max-sm:col-start-2">{c.body}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="screen tex bg-ink text-white [--tex:.06]" aria-labelledby="stored-title">
        <div className="wrap flex flex-col gap-9">
          <h2 id="stored-title" className="h-screen-title h-screen-title--sm">
            What is stored, and your part
          </h2>
          <div className="grid gap-x-16 gap-y-10 md:grid-cols-2">
            <Points title="What Tuple stores" items={STORED} />
            <Points title="What you can do" items={YOUR_PART} />
          </div>
        </div>
      </section>

      <section className="screen bg-sf-white" aria-labelledby="faq-title">
        <div className="wrap grid gap-x-16 gap-y-7 lg:grid-cols-[1fr_1.75fr]">
          <h2 id="faq-title" className="h-screen-title h-screen-title--sm">
            Security questions
          </h2>
          <PlainFaq items={faqs} />
        </div>
      </section>

      <CtaBand title="Read-only by design. Ready when you are." />
    </>
  );
}
