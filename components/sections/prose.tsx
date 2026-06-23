import type { Paragraph } from "@/content/sections/types";
import { RevealedParagraph } from "@/components/ui/revealed-paragraph";

/**
 * Props for the {@link Prose} component.
 */
interface ProseProps {
  /** Paragraphs to render, each with optional supporting citations. */
  body: Paragraph[];
}

/**
 * Renders body paragraphs at a comfortable reading measure, each followed by its
 * source citations so claims visibly trace to validated research.
 */
export function Prose({ body }: ProseProps) {
  return (
    <div className="space-y-6">
      {body.map((p, i) => (
        <RevealedParagraph key={p.text} paragraph={p} delay={i * 0.05} />
      ))}
    </div>
  );
}
