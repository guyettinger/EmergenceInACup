import type { CitationId } from "@/content/research/citations";

/**
 * Stable identifiers for the six sections, used for nav anchors and routing.
 */
export type SectionId =
  | "hero"
  | "history"
  | "micro"
  | "macro"
  | "simulator"
  | "recap";

/**
 * A single paragraph of body copy with the citations that back it.
 */
export interface Paragraph {
  /** The paragraph text (plain language, audience-appropriate). */
  text: string;
  /** Citation IDs supporting any scientific claims in this paragraph. */
  cites?: CitationId[];
}

/**
 * A named concept the learner should be able to explain in plain words.
 */
export interface ConceptCard {
  /** Short concept title (e.g. "Sensitivity to initial conditions"). */
  term: string;
  /** One-sentence plain-language explanation. */
  plain: string;
  /** Citation IDs supporting the concept, if it is a hard scientific claim. */
  cites?: CitationId[];
}

/**
 * Structured content for one section. The UI renders from this; prose is never
 * hardcoded inline in JSX.
 */
export interface SectionContent {
  /** Stable section id / anchor. */
  id: SectionId;
  /** Short nav label. */
  navLabel: string;
  /** Display eyebrow/kicker above the title. */
  kicker: string;
  /** Section title. */
  title: string;
  /** Optional one-line lede under the title. */
  lede?: string;
  /** Body paragraphs. */
  body: Paragraph[];
  /** Optional lead-in line shown above the concept cards, tying them to the
   * preceding demo (e.g. "the rules you just watched"). */
  conceptsIntro?: string;
  /** Optional concept cards highlighted in the section. */
  concepts?: ConceptCard[];
  /** Optional closing paragraph rendered after any concept cards (e.g. the
   * recap's emotional send-off). */
  outro?: Paragraph;
}
