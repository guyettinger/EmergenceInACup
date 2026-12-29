import {
  CITATIONS,
  type CitationId,
  type CitationTier,
} from "@/content/research/citations";

/**
 * Props for the {@link CitationRefs} component.
 */
interface CitationRefsProps {
  /** Citation IDs to render as small inline reference markers. */
  ids: CitationId[];
}

/**
 * Maps a citation tier to a short, friendly label for the hover card.
 * @param tier - The citation's evidence tier.
 * @returns A human-readable label.
 */
function tierLabel(tier: CitationTier): string {
  switch (tier) {
    case "primary-peer-reviewed":
      return "Peer-reviewed study";
    case "primary-institutional":
      return "Primary source";
    case "reputable-secondary":
      return "Reputable source";
    case "popular":
      return "Popular article";
  }
}

/**
 * Compact inline citations: small superscript reference markers that sit right
 * after the text without interrupting reading. Hovering or focusing a marker
 * reveals a card with the publisher, year, title, and source type, and the
 * marker links to the source. Replaces the older full-width source chips.
 *
 * On narrower screens the card is centered on the text instead of the marker, so
 * it can't run off the edge. That needs a `relative` parent, such as the `<p>`,
 * and a `<sup>` that isn't `relative` as it is by default.
 */
export function CitationRefs({ ids }: CitationRefsProps) {
  if (ids.length === 0) return null;

  return (
    <sup className="ml-0.5 inline-flex gap-0.5 align-super text-[0.7em] leading-none font-semibold max-lg:static">
      {ids.map((id, i) => {
        const c = CITATIONS[id];
        return (
          <span key={id} className="group inline-block lg:relative">
            <a
              href={c.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Source ${i + 1}: ${c.title}, ${c.publisher} ${c.year} (${tierLabel(c.tier)})`}
              className="text-crema hover:bg-crema hover:text-milk focus-visible:bg-crema focus-visible:text-milk rounded-[3px] px-[3px] py-px no-underline transition-colors max-lg:relative max-lg:-top-[0.5em]"
            >
              {i + 1}
            </a>
            <span
              role="tooltip"
              className="border-foam bg-milk text-espresso-ink pointer-events-none absolute inset-x-0 z-30 mx-auto w-56 max-w-full -translate-y-[calc(100%+24px)] rounded-lg border p-3 text-left text-[11px] leading-snug font-normal opacity-0 shadow-lg transition-opacity duration-150 group-focus-within:opacity-100 group-hover:opacity-100 lg:right-auto lg:bottom-[calc(100%+8px)] lg:left-1/2 lg:mx-0 lg:max-w-none lg:-translate-x-1/2 lg:translate-y-0"
            >
              <span className="text-crema block font-semibold">
                {c.publisher} · {c.year}
              </span>
              <span className="text-espresso-ink/80 mt-1 block">{c.title}</span>
              <span className="text-muted mt-1.5 block text-[10px] tracking-wide uppercase">
                {tierLabel(c.tier)}
              </span>
            </span>
          </span>
        );
      })}
    </sup>
  );
}
