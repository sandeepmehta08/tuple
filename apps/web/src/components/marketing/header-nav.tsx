"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { headerNav } from "@/content/nav";

/** Header links, with the current page underlined. */
export function HeaderNav() {
  const pathname = usePathname();
  return (
    <nav className="site-header__nav" aria-label="Main">
      {headerNav.map((l) => (
        <Link key={l.path} href={l.path} className="site-header__link" aria-current={pathname === l.path ? "page" : undefined}>
          {l.label}
        </Link>
      ))}
    </nav>
  );
}
