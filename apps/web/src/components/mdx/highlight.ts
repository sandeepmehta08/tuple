import { createHighlighter, type Highlighter, type ThemeRegistration } from "shiki";

/*
 * Server-side syntax highlighting for MDX code fences.
 * The theme is built from the kit code tokens (components.css .tok-*):
 * keyword #a9330a, function #7a2508, string #496d21, constant #343e46,
 * comment #56606a, punctuation #56606a, plain #12161a on #f7f8f9.
 */

const KIT_LIGHT: ThemeRegistration = {
  name: "tuple-light",
  type: "light",
  colors: {
    "editor.background": "#f7f8f9",
    "editor.foreground": "#12161a",
  },
  tokenColors: [
    { settings: { foreground: "#12161a" } },
    { scope: ["comment", "punctuation.definition.comment"], settings: { foreground: "#56606a" } },
    {
      scope: ["keyword", "storage", "storage.type", "storage.modifier", "keyword.control", "keyword.other"],
      settings: { foreground: "#a9330a" },
    },
    { scope: ["keyword.operator"], settings: { foreground: "#56606a" } },
    {
      scope: ["entity.name.function", "support.function", "meta.function-call entity.name.function", "variable.function"],
      settings: { foreground: "#7a2508" },
    },
    { scope: ["string", "string.quoted", "string.template", "punctuation.definition.string"], settings: { foreground: "#496d21" } },
    {
      scope: ["constant.numeric", "constant.language", "constant.character", "support.constant", "variable.language"],
      settings: { foreground: "#343e46" },
    },
    {
      scope: ["support.type.property-name.json", "support.type.property-name", "meta.object-literal.key"],
      settings: { foreground: "#7a2508" },
    },
    { scope: ["entity.name.type", "support.type", "support.class", "entity.name.class"], settings: { foreground: "#a9330a" } },
    { scope: ["punctuation", "meta.brace", "punctuation.separator", "punctuation.terminator"], settings: { foreground: "#56606a" } },
    { scope: ["variable", "variable.other", "variable.parameter"], settings: { foreground: "#12161a" } },
  ],
};

/** Fence language -> [shiki language, label shown in the code strip]. */
const LANGS: Record<string, [string, string]> = {
  js: ["javascript", "JavaScript"],
  javascript: ["javascript", "JavaScript"],
  ts: ["typescript", "TypeScript"],
  typescript: ["typescript", "TypeScript"],
  json: ["json", "JSON"],
  jsonc: ["jsonc", "JSON"],
  sql: ["sql", "SQL"],
  bash: ["bash", "Shell"],
  sh: ["bash", "Shell"],
  shell: ["bash", "Shell"],
  python: ["python", "Python"],
  py: ["python", "Python"],
  gs: ["javascript", "Apps Script"],
  appsscript: ["javascript", "Apps Script"],
  text: ["text", "Text"],
  txt: ["text", "Text"],
  http: ["http", "HTTP"],
};

const SHIKI_LANGS = ["javascript", "typescript", "json", "jsonc", "sql", "bash", "python", "http"] as const;

let highlighter: Promise<Highlighter> | null = null;

function getHighlighter() {
  highlighter ??= createHighlighter({ themes: [KIT_LIGHT], langs: [...SHIKI_LANGS] });
  return highlighter;
}

export function languageLabel(lang: string | undefined): string {
  if (!lang) return "Code";
  return LANGS[lang.toLowerCase()]?.[1] ?? lang;
}

const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Highlighted inner HTML of the <code> element (lines as spans). Falls back to escaped text. */
export async function highlightToHtml(code: string, lang: string | undefined): Promise<string> {
  const shikiLang = LANGS[(lang ?? "text").toLowerCase()]?.[0] ?? "text";
  if (shikiLang === "text") return escapeHtml(code);
  try {
    const hl = await getHighlighter();
    const html = hl.codeToHtml(code, { lang: shikiLang, theme: KIT_LIGHT.name! });
    const inner = html.match(/<code[^>]*>([\s\S]*)<\/code>/)?.[1];
    return inner ?? escapeHtml(code);
  } catch {
    return escapeHtml(code);
  }
}
