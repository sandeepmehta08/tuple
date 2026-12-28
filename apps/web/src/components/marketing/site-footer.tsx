import Link from "next/link";
import { Wordmark } from "@/components/ui/wordmark";
import { footerColumns } from "@/content/nav";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="wrap grid gap-x-12 gap-y-6 py-10 lg:grid-cols-[1fr_2.4fr]">
        <Link href="/" aria-label="Tuple home" className="self-start">
          <Wordmark size={21} />
        </Link>
        <nav aria-label="Footer" className="grid grid-cols-2 gap-x-6 gap-y-6 md:grid-cols-4">
          {footerColumns.map((c) => (
            <div key={c.title}>
              <p className="flex min-h-9 items-center font-medium">{c.title}</p>
              <ul className="m-0 list-none p-0">
                {c.links.map((l) => (
                  <li key={l.path}>
                    <Link href={l.path}>{l.label}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>
    </footer>
  );
}
