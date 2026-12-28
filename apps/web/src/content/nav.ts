import { LOGIN } from "@/lib/site";

/** Links in the site header. "/#..." paths jump to a section of the home page. */
export const headerNav = [
  { path: "/#product", label: "Product" },
  { path: "/security", label: "Security" },
  { path: "/pricing", label: "Pricing" },
] as const;

export const DEMO = "/login?demo=1";

export const footerColumns = [
  {
    title: "Product",
    links: [
      { path: "/features", label: "Features" },
      { path: "/security", label: "Security" },
      { path: "/pricing", label: "Pricing" },
    ],
  },
  {
    title: "Connect",
    links: [
      { path: "/chat-with-sql", label: "SQL databases" },
      { path: "/chat-with-google-sheets", label: "Google Sheets" },
      { path: "/chat-with-pdf", label: "PDFs" },
    ],
  },
  {
    title: "Learn",
    links: [
      { path: "/use-cases", label: "Use cases" },
      { path: "/integrations", label: "AI providers" },
      { path: "/byok", label: "Your own key" },
    ],
  },
  {
    title: "Start",
    links: [
      { path: DEMO, label: "Try the demo" },
      { path: LOGIN, label: "Log in" },
    ],
  },
] as const;
