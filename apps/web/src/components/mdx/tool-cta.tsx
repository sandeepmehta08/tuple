import Link from "next/link";
import type { ReactNode } from "react";

/*
 * Inline call to action for a connector page: a white hairline
 * card with a small gradient tile, title, one line and an arrow link.
 */
export interface ToolCtaProps {
  href: string;
  title: string;
  description?: string;
  cta?: string;
  children?: ReactNode;
}

export function ToolCta({ href, title, description, cta, children }: ToolCtaProps) {
  return (
    <Link href={href} className="tool-cta group">
      <span className="tool-cta__tile" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 12h14M13 6l6 6-6 6" />
        </svg>
      </span>
      <span className="tool-cta__text">
        <span className="tool-cta__eyebrow">Try it in Tuple</span>
        <span className="tool-cta__title">{title}</span>
        {description || children ? <span className="tool-cta__desc">{description ?? children}</span> : null}
      </span>
      <span className="tool-cta__go">
        {cta ?? "Learn more"}
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M5 12h14M13 6l6 6-6 6" />
        </svg>
      </span>
    </Link>
  );
}
