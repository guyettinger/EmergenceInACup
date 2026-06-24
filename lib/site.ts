/**
 * Single source of truth for site-wide identity used by metadata, link-sharing
 * cards (Open Graph / Twitter), and JSON-LD structured data.
 */
export const SITE = {
  /** Canonical production origin (no trailing slash). */
  url: "https://emergence-in-a-cup.vercel.app",
  name: "Emergence in a Cup",
  title: "Emergence in a Cup — Latte Art & Emergent Dynamics",
  description:
    "An interactive, scroll-driven guide to emergent dynamics — how simple local rules create complex patterns — taught through latte art, ending in a real WebGL pour simulator.",
  /** Social share image, relative to the site origin. */
  ogImage: "/images/latte-heart.jpg",
  locale: "en_US",
  author: "Guy Ettinger",
} as const;
