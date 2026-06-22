import type { Paragraph } from "@/content/sections/types";
import { CitationRefs } from "@/components/ui/citation-ref";
import { Reveal } from "@/components/ui/reveal";

/**
 * Props for the {@link Prose} component.
 */
interface ProseProps {
  /** Paragraphs to render, each with optional supporting citations. */
  body: Paragraph[];
}

/**
 * Renders body paragraphs at a comfortable reading measure, each followed by its
 * source chips so claims visibly trace to validated research.
 */
export function Prose({ body }: ProseProps) {
  return (
    <div className="space-y-6">
      {body.map((p, i) => (
        <Reveal key={i} delay={i * 0.05}>
          <p className="text-lg leading-8 text-espresso-ink/90">
            {p.text}
            {p.cites ? <CitationRefs ids={p.cites} /> : null}
          </p>
        </Reveal>
      ))}
    </div>
  );
}
