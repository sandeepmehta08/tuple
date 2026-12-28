import { FACTS } from "@/lib/site";
import type { HomeContent } from "../types";

/** Home page copy that is data rather than layout: the hero lead and FAQs. */
export const home: HomeContent = {
  lead: "Connect a SQL database, Google Sheets or your PDFs. Get answers with charts built from real rows, and the SQL behind them.",
  faqs: [
    {
      q: "Which databases work?",
      a: "PostgreSQL today, including hosted ones like Neon, Supabase and Render. You can also use Google Sheets, PDFs and text files.",
    },
    {
      q: "What does the AI model see?",
      a: `The question, a summary of your schema and the rows a query returns, up to ${FACTS.maxRowsPerQuery} rows. Sensitive-looking fields are removed first.`,
    },
    {
      q: "Where do the numbers in a chart come from?",
      a: "From the rows your query returned. The AI only writes the explanation around them.",
    },
    {
      q: "Is Tuple free?",
      a: `Your first ${FACTS.freeQuestions} questions are free on Gemini, with no card. After that you can add your own AI key and pay the provider directly.`,
    },
    {
      q: "Do I need to sign up to try it?",
      a: "No. The demo opens a sandbox with sample data, so you can ask questions before you connect anything.",
    },
  ],
};
