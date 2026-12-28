import { FACTS, SIGNUP } from "@/lib/site";
import type { PricingContent } from "../types";

/**
 * Document upload limits. These mirror the API defaults in
 * apps/api/src/config/env.ts (MAX_UPLOAD_SIZE_MB, UPLOAD_RATE_LIMIT_PER_HOUR).
 * TODO: move into FACTS in src/lib/site.ts.
 */
export const UPLOAD_LIMITS = { maxFileMb: 20, uploadsPerHour: 10 } as const;

const uploads = `${UPLOAD_LIMITS.uploadsPerHour} per hour, ${UPLOAD_LIMITS.maxFileMb} MB each`;

/** Rows of the "Compare the two" table on /pricing. */
export const compareRows: { label: string; free: string; byok: string }[] = [
  { label: "Questions", free: String(FACTS.freeQuestions), byok: "Unlimited, billed by your provider" },
  { label: "Models", free: "Gemini", byok: "The model you pick" },
  { label: "Rows per query", free: `Up to ${FACTS.maxRowsPerQuery}`, byok: `Up to ${FACTS.maxRowsPerQuery}` },
  { label: "Query timeout", free: `${FACTS.queryTimeoutS} seconds`, byok: `${FACTS.queryTimeoutS} seconds` },
  { label: "Document uploads", free: uploads, byok: uploads },
  { label: "Web search", free: "Optional", byok: "Optional" },
  { label: "Price from Tuple", free: "Free", byok: "Free" },
];

export const pricing: PricingContent = {
  lead: `Your first ${FACTS.freeQuestions} questions run on Gemini at no cost. After that, add your own AI key and keep asking. Tuple adds no fee on top.`,
  tiers: [
    {
      id: "free",
      name: "Free",
      price: `${FACTS.freeQuestions} questions`,
      summary: "Try it on your own data.",
      features: ["No card and no key", "Runs on Gemini", "Charts, rows and SQL", "Database, Sheets and PDFs"],
      cta: { label: "Start free", href: SIGNUP },
    },
    {
      id: "byok",
      name: "Your own key",
      price: "Unlimited",
      summary: "Pay your AI provider directly.",
      features: [
        `${FACTS.byokProviders.slice(0, -1).join(", ")} or ${FACTS.byokProviders.at(-1)}`,
        "You pick the model",
        "Everything in Free",
        "Remove your key any time",
      ],
      cta: { label: "Set up your key", href: "/byok" },
    },
  ],
};
