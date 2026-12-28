import Link from "next/link";
import type { ReactNode } from "react";
import { AnswerCard } from "@/components/marketing/answer-card";
import { CtaBand } from "@/components/marketing/cta-band";
import { PlainFaq } from "@/components/marketing/plain-faq";
import { JsonLd } from "@/components/seo/JsonLd";
import { ButtonLink } from "@/components/ui/button";
import { home } from "@/content/data/home";
import { DEMO } from "@/content/nav";
import { graph, organization, softwareApplication, website } from "@/lib/jsonld";
import { pageMetadata } from "@/lib/seo";
import { FACTS, SIGNUP } from "@/lib/site";

export const metadata = pageMetadata("/");

const KEY_FACTS = [
  { title: "Read-only", body: "Tuple can't change your data" },
  { title: "Three kinds of source", body: "PostgreSQL, Google Sheets and PDFs" },
  { title: "Nothing hidden", body: "See the rows and the query every time" },
  { title: `${FACTS.freeQuestions} questions free`, body: "No card needed" },
];

const STATEMENTS = ["SELECT * FROM orders", "INSERT INTO orders", "UPDATE customers", "DELETE FROM orders", "DROP TABLE customers"];

const LIMITS = [
  { title: "Sensitive fields stay out", body: "Passwords, tokens and card numbers are removed before the AI sees a result." },
  { title: "Small, quick queries", body: `At most ${FACTS.maxRowsPerQuery} rows and ${FACTS.queryTimeoutS} seconds each.` },
  { title: "You choose the tables", body: "Tuple only sees the ones you share." },
];

function Step({ n, title, body, children }: { n: number; title: string; body: string; children: ReactNode }) {
  return (
    <li className="flex flex-col reveal overflow-hidden rounded-card bg-sf">
      <div className="flex min-h-[164px] flex-1 flex-col justify-center gap-2 p-5 pb-2 text-[14px]">{children}</div>
      <div className="flex flex-col gap-1.5 p-5">
        <h3 className="text-[17px] font-semibold tracking-[-0.02em]">
          <span className="font-mono font-medium text-indigo-600">({n})</span> {title}
        </h3>
        <p className="text-[15px] leading-[1.5] text-tx-tertiary">{body}</p>
      </div>
    </li>
  );
}

function Source({ name, kind }: { name: string; kind: string }) {
  return (
    <div className="flex justify-between gap-3 rounded-md bg-sf-white px-3.5 py-2.5">
      <span className="font-medium">{name}</span>
      <span className="text-tx-tertiary">{kind}</span>
    </div>
  );
}

const Kw = ({ children }: { children: ReactNode }) => <span className="text-indigo-600">{children}</span>;

export default function HomePage() {
  return (
    <>
      <JsonLd data={graph(organization(), website(), softwareApplication())} />

      <section className="screen tex">
        <div className="wrap flex flex-col gap-10">
          <div className="grid items-center gap-x-16 gap-y-9 lg:grid-cols-[1fr_1.25fr]">
            <div className="rise flex min-w-0 flex-col gap-5">
              <h1 className="h-screen-title">Ask your database in plain English</h1>
              <p className="max-w-[44ch] text-pretty text-[17px] leading-[1.5] text-tx-tertiary">{home.lead}</p>
              <div className="flex flex-wrap gap-2.5">
                <ButtonLink href={SIGNUP} size="lg">
                  Start free
                </ButtonLink>
                <ButtonLink href={DEMO} variant="soft" size="lg">
                  Try the demo
                </ButtonLink>
              </div>
            </div>
            <div className="rise min-w-0 [--i:2]">
              <AnswerCard />
            </div>
          </div>
          <ul className="m-0 grid list-none gap-x-7 gap-y-5 p-0 sm:grid-cols-2 lg:grid-cols-4" aria-label="Key facts">
            {KEY_FACTS.map((f) => (
              <li key={f.title} className="rise [--i:4]">
                <p className="text-[15px] font-semibold">{f.title}</p>
                <p className="mt-0.5 text-[14px] leading-[1.45] text-tx-tertiary">{f.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="product" className="screen bg-sf-white">
        <div className="wrap flex flex-col gap-10">
          <div className="grid items-end gap-x-16 gap-y-4 lg:grid-cols-[1.7fr_1fr]">
            <h2 className="h-screen-title">From a question to an answer you can check</h2>
            <p className="text-[16px] leading-[1.5] text-tx-tertiary">
              No SQL needed to ask. The SQL is always there when you want to see it.
            </p>
          </div>
          <ol className="m-0 grid list-none gap-5 p-0 lg:grid-cols-3">
            <Step n={1} title="Connect" body="Use PostgreSQL, including Neon, Supabase and Render. Or add a Google Sheet or a PDF.">
              <Source name="Sample shop" kind="PostgreSQL" />
              <Source name="Q3 pipeline" kind="Google Sheets" />
              <Source name="Vendor agreement" kind="PDF" />
            </Step>
            <Step n={2} title="Ask" body="Type it the way you'd ask a teammate. The AI writes the query for you.">
              <p className="self-end rounded-lg bg-ink px-3.5 py-2.5 text-white">Top 10 customers by order value</p>
              <p className="self-end rounded-lg bg-ink px-3.5 py-2.5 text-white">Now only this month</p>
            </Step>
            <Step n={3} title="Check" body="See the chart, the rows it came from and the exact query that ran.">
              <p className="rounded-md bg-sf-white p-3.5 font-mono text-[13px] leading-[1.6]">
                <Kw>SELECT</Kw> product, <Kw>SUM</Kw>(amount)
                <br />
                <Kw>FROM</Kw> orders …
              </p>
              <p className="rounded-md bg-indigo-100 p-3.5 font-mono text-[13px]">
                <Kw>(</Kw>&apos;Canvas tote&apos;, 412300<Kw>)</Kw>
              </p>
            </Step>
          </ol>
        </div>
      </section>

      <section id="security" className="screen tex bg-ink text-white [--tex:.06]">
        <div className="wrap flex flex-col gap-10">
          <div className="grid items-center gap-x-[88px] gap-y-10 lg:grid-cols-2">
            <div className="flex flex-col gap-4">
              <h2 className="h-screen-title h-screen-title--sm">
                It can read your data.
                <br />
                It can&apos;t change it.
              </h2>
              <p className="max-w-[46ch] text-[16px] leading-[1.55] text-sky-300">
                Every query is checked before it reaches your database. If it isn&apos;t a SELECT on a table you shared, it doesn&apos;t run.
              </p>
              <Link href="/security" className="inline-flex min-h-11 items-center self-start font-medium text-[#ff9a6b] underline-offset-4 hover:underline">
                See how every query is checked
              </Link>
            </div>
            <ul className="m-0 list-none rounded-card bg-white/5 px-5 py-2.5 font-mono text-[14px]">
              {STATEMENTS.map((s, i) => (
                <li key={s} className="reveal flex justify-between gap-4 py-2.5">
                  <span className={i ? "text-[#a9b3bb]" : undefined}>{s}</span>
                  <span className={i ? "text-[#ff9a6b]" : undefined}>{i ? "refused" : "runs"}</span>
                </li>
              ))}
            </ul>
          </div>
          <ul className="m-0 grid list-none gap-x-7 gap-y-5 p-0 md:grid-cols-3" aria-label="Limits">
            {LIMITS.map((l) => (
              <li key={l.title} className="reveal">
                <p className="text-[15px] font-semibold">{l.title}</p>
                <p className="mt-0.5 text-[14px] leading-[1.5] text-sky-300">{l.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="screen bg-sf-white" aria-labelledby="faq-title">
        <div className="wrap grid gap-x-20 gap-y-7 lg:grid-cols-[1fr_2fr]">
          <h2 id="faq-title" className="h-screen-title">
            Questions people ask
          </h2>
          <PlainFaq items={home.faqs} />
        </div>
      </section>

      <CtaBand />
    </>
  );
}
