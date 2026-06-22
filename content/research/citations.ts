/**
 * Typed, structured citations for the app.
 *
 * Every scientific claim rendered in the UI references one of these IDs (via
 * {@link Citation.id}). The prose lives in `content/research/latte-emergence.md`;
 * this module is the machine-readable source of truth the section content modules
 * import. Do not add a citation here unless it is verified in the research doc.
 */

/**
 * The strength/quality tier of a source, used to keep scientific claims tied to
 * the strongest available evidence.
 */
export type CitationTier =
  | "primary-peer-reviewed"
  | "primary-institutional"
  | "reputable-secondary"
  | "popular";

/**
 * A single verified source.
 */
export interface Citation {
  /** Stable kebab-case identifier referenced from content modules. */
  id: string;
  /** Human-readable short title. */
  title: string;
  /** Publication / outlet. */
  publisher: string;
  /** Publication year. */
  year: number;
  /** Canonical URL (verified reachable). */
  url: string;
  /** DOI, when the source is a journal article. */
  doi?: string;
  /** Evidence tier. */
  tier: CitationTier;
  /** Why/where this source is used, and any usage caveats. */
  note?: string;
}

/**
 * All citations, keyed by ID. Frozen to prevent accidental mutation at runtime.
 */
export const CITATIONS = {
  "nature-2017": {
    id: "nature-2017",
    title: "Laboratory layered latte",
    publisher: "Nature Communications",
    year: 2017,
    url: "https://www.nature.com/articles/s41467-017-01852-2",
    doi: "10.1038/s41467-017-01852-2",
    tier: "primary-peer-reviewed",
    note: "The primary study. Establishes the critical injection velocity and double-diffusive layering.",
  },
  "jfm-2020": {
    id: "jfm-2020",
    title:
      "Café latte: spontaneous layer formation in laterally cooled double diffusive convection",
    publisher: "Journal of Fluid Mechanics",
    year: 2020,
    url: "https://www.cambridge.org/core/journals/journal-of-fluid-mechanics/article/cafe-latte-spontaneous-layer-formation-in-laterally-cooled-double-diffusive-convection/CBF2D3678648DFECF7ECFE32E9E7EAEC",
    tier: "primary-peer-reviewed",
    note: "Peer-reviewed follow-up formalizing the laterally cooled DDC mechanism.",
  },
  "princeton-news-2017": {
    id: "princeton-news-2017",
    title:
      "Coffee physics: Layering café lattes yields insights for engineering, medicine and beyond",
    publisher: "Princeton University",
    year: 2017,
    url: "https://www.princeton.edu/news/2017/12/13/coffee-physics-layering-cafe-lattes-yields-insights-engineering-medicine-and",
    tier: "primary-institutional",
    note: "Replaces the garbled mae.princeton.edu URL from the seed document.",
  },
  "smithsonian-2017": {
    id: "smithsonian-2017",
    title: "The Physics Behind the Layers in Your Latte",
    publisher: "Smithsonian Magazine",
    year: 2017,
    url: "https://www.smithsonianmag.com/smart-news/physics-behind-layers-your-latte-180967546/",
    tier: "reputable-secondary",
  },
  "wikipedia-latte-art": {
    id: "wikipedia-latte-art",
    title: "Latte art",
    publisher: "Wikipedia",
    year: 2025,
    url: "https://en.wikipedia.org/wiki/Latte_art",
    tier: "reputable-secondary",
    note: "Used for history (Schomer, Kelly, Lupi, dates) and microfoam/crema framing.",
  },
  "livescience-2016": {
    id: "livescience-2016",
    title: "How Does Latte Art Work?",
    publisher: "Live Science",
    year: 2016,
    url: "https://www.livescience.com/55696-how-does-latte-art-work.html",
    tier: "popular",
    note: "Used ONLY for microfoam texture/steaming and buoyancy framing — NOT for viscoelasticity or laminar-flow claims (the article does not substantiate them).",
  },
} as const satisfies Record<string, Citation>;

/**
 * Union of valid citation IDs, so content modules can only reference real
 * sources (compile-time safety).
 */
export type CitationId = keyof typeof CITATIONS;

/**
 * Look up a citation by ID.
 * @param id - A valid {@link CitationId}.
 * @returns The matching {@link Citation}.
 */
export function getCitation(id: CitationId): Citation {
  return CITATIONS[id];
}
