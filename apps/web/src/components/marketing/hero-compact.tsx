import type { ReactNode } from "react";
import { withLineBreaks } from "@/components/ui/section";
import { cn } from "@/lib/cn";

/* Centred hero for inner pages: badge, title, lead and buttons. */

export interface HeroCompactProps {
  /** Small badge text above the title. */
  eyebrow?: ReactNode;
  /** The page h1. "\n" forces a line break. */
  title: string;
  lead?: ReactNode;
  /** Buttons row. */
  actions?: ReactNode;
  /** Anything under the actions (chips, a note). */
  children?: ReactNode;
  className?: string;
}

export function HeroCompact({ eyebrow, title, lead, actions, children, className }: HeroCompactProps) {
  return (
    <section className={cn("hero hero--compact tex tex--center", className)}>
      <div className="container hero__content">
        {eyebrow ? (
          <div className="hero-badge">
            <p className="hero-badge__text">{eyebrow}</p>
          </div>
        ) : null}
        <h1 className="h-hero rise">{withLineBreaks(title)}</h1>
        {lead ? <p className="lead rise mx-auto max-w-[600px] text-balance [--i:1]">{lead}</p> : null}
        {actions ? <div className="hero__actions rise [--i:2]">{actions}</div> : null}
        {children}
      </div>
    </section>
  );
}
