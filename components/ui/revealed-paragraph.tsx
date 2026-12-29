import type { Paragraph } from "@/content/sections/types";
import { CitationRefs } from "@/components/ui/citation-ref";
import { Reveal } from "@/components/ui/reveal";
import { cn } from "@/lib/utils";

/**
 * The shared body-copy type scale for long-form reading comfort (generous size
 * and line height). Reused anywhere section prose is rendered so the reading
 * measure stays consistent.
 */
export const BODY_TEXT = "text-lg leading-8 text-espresso-ink/90";

/**
 * Props for the {@link RevealedParagraph} component.
 */
interface RevealedParagraphProps {
  /** The paragraph text plus any citations backing its claims. */
  paragraph: Paragraph;
  /** Optional scroll-reveal stagger delay in seconds. */
  delay?: number;
  /** Optional spacing/layout classes applied to the reveal wrapper. */
  className?: string;
}

/**
 * A single body paragraph that fades into view on scroll and renders its source
 * citations inline, so claims visibly trace to the validated research. The
 * canonical way to render section prose (used by {@link Prose} and sections that
 * interleave paragraphs with demos).
 */
export function RevealedParagraph({
  paragraph,
  delay,
  className,
}: RevealedParagraphProps) {
  return (
    <Reveal delay={delay} className={className}>
      <p className={cn("relative", BODY_TEXT)}>
        {paragraph.text}
        {paragraph.cites ? <CitationRefs ids={paragraph.cites} /> : null}
      </p>
    </Reveal>
  );
}
