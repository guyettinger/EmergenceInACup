import type { ConceptCard } from "@/content/sections/types";
import { CitationRefs } from "@/components/ui/citation-ref";
import { Reveal } from "@/components/ui/reveal";
import { BODY_TEXT } from "@/components/ui/revealed-paragraph";
import { cn } from "@/lib/utils";

/**
 * Props for the {@link ConceptCards} component.
 */
interface ConceptCardsProps {
  /** The named concepts to display as cards. */
  concepts: ConceptCard[];
  /** Optional lead-in line above the grid, framing the cards (e.g. as the
   * rules a preceding demo just showed). */
  intro?: string;
}

/**
 * Renders the named takeaways of a section as a tidy grid of cards, reinforcing
 * the plain-language vocabulary the learner should leave able to use. An
 * optional {@link ConceptCardsProps.intro} line ties the cards to what came
 * before (e.g. an interactive demo).
 */
export function ConceptCards({ concepts, intro }: ConceptCardsProps) {
  return (
    <div className="mt-10">
      {intro ? (
        <Reveal>
          <p className={BODY_TEXT}>{intro}</p>
        </Reveal>
      ) : null}
      <div className={cn("grid gap-4 sm:grid-cols-2", intro && "mt-6")}>
        {concepts.map((c, i) => (
          <Reveal key={c.term} delay={i * 0.06}>
            <article className="border-foam bg-milk h-full rounded-2xl border p-5 shadow-sm">
              <h3 className="text-espresso-ink text-base font-semibold">
                {c.term}
              </h3>
              <p className="text-muted relative mt-2 text-sm leading-6">
                {c.plain}
                {c.cites ? <CitationRefs ids={c.cites} /> : null}
              </p>
            </article>
          </Reveal>
        ))}
      </div>
    </div>
  );
}
