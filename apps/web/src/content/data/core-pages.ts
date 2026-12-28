import { FACTS } from "@/lib/site";
import type { CorePage } from "../types";

/**
 * Home, pricing, security, byok, about, contact and the section index pages.
 * Owned by the marketing shell. Other sections may append their index pages
 * at the end of the list.
 */
export const corePages: CorePage[] = [
  {
    kind: "core",
    path: "/",
    title: "Tuple: AI Data Analyst for SQL, Sheets and PDFs",
    description:
      "Tuple is a read-only AI data analyst. Ask SQL databases, Google Sheets and PDFs in plain English and get charts, cited answers and the exact queries used.",
    h1: "Ask your database\nin plain English",
    primaryKeyword: "ai data analyst",
    secondaryKeywords: ["chat with sql database", "ask database in plain english", "ai for google sheets", "chat with pdf"],
    status: "published",
    priority: "P0",
    updated: "2026-10-14",
    og: { template: "default", eyebrow: "AI data analyst", title: "Ask your database in plain English" },
    related: ["/features", "/security", "/pricing", "/chat-with-sql"],
    navLabel: "Home",
  },
  {
    kind: "core",
    path: "/pricing",
    title: "Pricing: Free, or Bring Your Own AI Key",
    description:
      "Tuple is free for your first 50 questions on Gemini. Then bring your own OpenAI, Anthropic, OpenRouter, Gemini or Groq key and pay the provider directly.",
    h1: "Free to start.\nYour key to scale.",
    primaryKeyword: "Tuple pricing",
    secondaryKeywords: ["ai data analyst pricing", "bring your own key", "free ai sql tool"],
    status: "published",
    priority: "P0",
    updated: "2026-10-14",
    og: { template: "default", eyebrow: "Pricing", title: "Free to start. Your key to scale." },
    related: ["/byok", "/features", "/security"],
    navLabel: "Pricing",
  },
  {
    kind: "core",
    path: "/security",
    title: "Security: How Tuple Keeps Your Data Read-Only",
    description:
      `How Tuple protects your data: SELECT-only queries, a ${FACTS.maxRowsPerQuery}-row cap per query, a ${FACTS.queryTimeoutS} second timeout, encrypted connection strings and hidden sensitive fields.`,
    h1: "Read-only AI access\nto your database",
    primaryKeyword: "is it safe to connect database to ai",
    secondaryKeywords: ["read-only sql ai", "ai database security", "pii redaction"],
    status: "published",
    priority: "P0",
    updated: "2026-10-14",
    og: { template: "default", eyebrow: "Security", title: "Read-only AI access to your database" },
    related: ["/chat-with-sql", "/byok", "/features"],
    navLabel: "Security",
  },
  {
    kind: "core",
    path: "/byok",
    title: "Bring Your Own Key: OpenAI, Claude, Gemini",
    description:
      "Use your own OpenAI, Anthropic, OpenRouter, Gemini or Groq API key in Tuple. Pick the model, pay the provider directly, and remove the key at any time.",
    h1: "Your key.\nYour model.",
    primaryKeyword: "bring your own api key",
    secondaryKeywords: ["byok ai", "use own openai key", "use claude api key"],
    status: "published",
    priority: "P1",
    updated: "2026-10-14",
    og: { template: "default", eyebrow: "Bring your own key", title: "Your key. Your model." },
    related: ["/pricing", "/security", "/features"],
    navLabel: "Bring your own key",
  },
  {
    kind: "core",
    path: "/use-cases",
    title: "Use cases: ask SQL, Sheets and PDFs",
    description: "How teams use Tuple: product analytics and orders in a SQL database, pipelines and finance in Google Sheets, and research across PDFs, with the queries shown.",
    h1: "Use cases",
    primaryKeyword: "use cases",
    secondaryKeywords: [],
    status: "published",
    priority: "P0",
    updated: "2026-10-14",
    og: { template: "default", eyebrow: "Use cases", title: "Use cases: ask SQL, Sheets and PDFs" },
    related: ["/chat-with-sql"],
    navLabel: "Use cases",
  },
  {
    kind: "core",
    path: "/integrations",
    title: "Integrations: bring your own AI model key",
    description: "Use Tuple with your own OpenAI, Anthropic, OpenRouter, Gemini or Groq API key. Unlimited questions over SQL, Sheets and PDFs, billed by your provider.",
    h1: "Integrations",
    primaryKeyword: "integrations",
    secondaryKeywords: [],
    status: "published",
    priority: "P0",
    updated: "2026-10-14",
    og: { template: "default", eyebrow: "Integrations", title: "Integrations: bring your own AI model key" },
    related: ["/chat-with-sql"],
    navLabel: "Integrations",
  },
];
