import Link from "next/link";
import { CtaBand } from "@/components/marketing/cta-band";
import { JsonLd } from "@/components/seo/JsonLd";
import { ButtonLink } from "@/components/ui/button";
import { compareRows, pricing, UPLOAD_LIMITS } from "@/content/data/pricing";
import { cn } from "@/lib/cn";
import { breadcrumbList, graph, softwareApplication } from "@/lib/jsonld";
import { breadcrumbsFor, getPage } from "@/lib/registry";
import { pageMetadata } from "@/lib/seo";
import { FACTS } from "@/lib/site";

const PATH = "/pricing";

const PROVIDERS = [
  { slug: "openai", name: "OpenAI" },
  { slug: "anthropic", name: "Anthropic" },
  { slug: "openrouter", name: "OpenRouter" },
  { slug: "gemini", name: "Gemini" },
  { slug: "groq", name: "Groq" },
];

export const metadata = pageMetadata(PATH);

export default function PricingPage() {
  return (
    <>
      <JsonLd data={graph(breadcrumbList(breadcrumbsFor(PATH)), softwareApplication())} />

      <section className="screen tex">
        <div className="wrap flex flex-col gap-10">
          <div className="grid items-center gap-x-16 gap-y-9 lg:grid-cols-[1fr_1.75fr]">
            <div className="flex flex-col rise gap-4">
              <h1 className="h-screen-title">{(getPage(PATH)?.h1 ?? "Free to start. Your key to scale.").replace(/\n/g, " ")}</h1>
              <p className="max-w-[40ch] text-[16px] leading-[1.55] text-tx-tertiary">{pricing.lead}</p>
            </div>
            <div className="grid gap-5 md:grid-cols-2">
              {pricing.tiers.map((t) => (
                <div
                  key={t.id}
                  className={cn(
                    "rise flex flex-col gap-3 rounded-card bg-sf-white p-6 [--i:2]",
                    t.id === "free" ? "shadow-[0_1px_2px_rgba(18,22,26,.05),0_20px_44px_-24px_rgba(18,22,26,.28)]" : "bg-sf-white/70",
                  )}
                >
                  <h2 className="text-[15px] font-medium text-tx-tertiary">{t.name}</h2>
                  <p className="text-[27px] font-semibold leading-[1.1] tracking-[-0.035em]">{t.price}</p>
                  <p className="leading-[1.5] text-tx-tertiary">{t.summary}</p>
                  <ul className="m-0 list-none mb-2 p-0 text-[15px] leading-[1.4]">
                    {t.features.map((f) => (
                      <li key={f} className="flex gap-2.5 py-1.5 before:font-mono before:text-indigo-600 before:content-['+']">
                        {f}
                      </li>
                    ))}
                  </ul>
                  <ButtonLink href={t.cta.href} variant={t.id === "free" ? "ink" : "soft"} size="lg" className="mt-auto">
                    {t.cta.label}
                  </ButtonLink>
                </div>
              ))}
            </div>
          </div>
          <p className="text-[14px] leading-[1.5] text-tx-tertiary">
            On both plans: up to {FACTS.maxRowsPerQuery} rows per query, a {FACTS.queryTimeoutS}-second limit, and{" "}
            {UPLOAD_LIMITS.uploadsPerHour} uploads an hour of up to {UPLOAD_LIMITS.maxFileMb} MB each.
          </p>
        </div>
      </section>

      <section className="screen bg-sf-white" aria-labelledby="compare-title">
        <div className="wrap flex flex-col gap-6">
          <h2 id="compare-title" className="h-screen-title h-screen-title--sm">
            Compare the two
          </h2>
          <div className="overflow-x-auto" role="region" aria-labelledby="compare-title" tabIndex={0}>
            <table className="w-full min-w-[620px] text-left text-[15px] leading-[1.4]">
              <thead>
                <tr className="border-b border-st">
                  {["What you get", "Free", "Your own key"].map((h) => (
                    <th key={h} scope="col" className="w-1/3 px-4 py-3 font-semibold">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {compareRows.map((r) => (
                  <tr key={r.label} className="border-b border-st last:border-b-0">
                    <th scope="row" className="px-4 py-3 font-normal text-tx-tertiary">
                      {r.label}
                    </th>
                    <td className="px-4 py-3">{r.free}</td>
                    <td className="px-4 py-3">{r.byok}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="flex flex-wrap items-center gap-x-5 text-[14px] text-tx-tertiary">
            How to add a key:
            {PROVIDERS.map((p) => (
              <Link key={p.slug} href={`/integrations/${p.slug}`} className="inline-flex min-h-11 items-center text-tx underline underline-offset-4">
                {p.name}
              </Link>
            ))}
          </p>
        </div>
      </section>

      <CtaBand />
    </>
  );
}
