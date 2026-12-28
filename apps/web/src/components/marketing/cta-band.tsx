import { ButtonLink } from "@/components/ui/button";
import { FACTS, SIGNUP } from "@/lib/site";

export interface CtaBandProps {
  title?: string;
  /** Extra button beside "Start free". */
  secondary?: { label: string; href: string };
}

/** Full-width orange band that closes every public page. */
export function CtaBand({ title = `Your first ${FACTS.freeQuestions} questions are free.`, secondary }: CtaBandProps) {
  return (
    <section className="cta-band tex" aria-label="Get started">
      <div className="wrap flex flex-wrap items-center justify-between gap-6 py-11">
        <h2 className="h-screen-title h-screen-title--sm">{title.replace(/\s*\n\s*/g, " ")}</h2>
        <div className="flex flex-wrap gap-2.5">
          <ButtonLink href={SIGNUP} variant="soft" size="lg">
            Start free
          </ButtonLink>
          {secondary ? (
            <ButtonLink href={secondary.href} variant="soft" size="lg">
              {secondary.label}
            </ButtonLink>
          ) : null}
        </div>
      </div>
    </section>
  );
}
