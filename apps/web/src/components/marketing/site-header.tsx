import Link from "next/link";
import { ButtonLink } from "@/components/ui/button";
import { Wordmark } from "@/components/ui/wordmark";
import { LOGIN, SIGNUP } from "@/lib/site";
import { HeaderNav } from "./header-nav";

export function SiteHeader() {
  return (
    <header className="site-header">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-10 focus:rounded-md focus:bg-sf-white focus:px-4 focus:py-2 focus:text-[14px] focus:shadow-card"
      >
        Skip to content
      </a>
      <div className="wrap site-header__row">
        <Link href="/" aria-label="Tuple home" className="inline-flex min-h-11 items-center">
          <Wordmark size={19} />
        </Link>
        <HeaderNav />
        <div className="site-header__actions">
          <ButtonLink href={LOGIN} variant="soft" className="max-md:min-h-11">
            Log in
          </ButtonLink>
          <ButtonLink href={SIGNUP} className="max-md:min-h-11">
            Start free
          </ButtonLink>
        </div>
      </div>
    </header>
  );
}
