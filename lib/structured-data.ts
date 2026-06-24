import { SITE } from "@/lib/site";

/**
 * Schema.org JSON-LD describing the site. Emitted in the document head so search
 * engines and link-sharing surfaces understand this as an educational resource
 * rather than a generic page. Modeled as a `@graph` of a {@link "WebSite"} and a
 * {@link "LearningResource"} that share the same canonical URL.
 *
 * @see https://schema.org/LearningResource
 */
export const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${SITE.url}/#website`,
      url: SITE.url,
      name: SITE.name,
      description: SITE.description,
      inLanguage: "en",
    },
    {
      "@type": "LearningResource",
      "@id": `${SITE.url}/#resource`,
      isPartOf: { "@id": `${SITE.url}/#website` },
      url: SITE.url,
      name: SITE.title,
      description: SITE.description,
      inLanguage: "en",
      learningResourceType: "interactive guide",
      interactivityType: "active",
      educationalLevel: "beginner",
      isAccessibleForFree: true,
      teaches: [
        "Emergent dynamics: simple local rules producing complex global patterns",
        "Sensitivity to initial conditions",
        "Laminar flow",
        "Double-diffusive convection",
      ],
      about: [
        { "@type": "Thing", name: "Emergence" },
        { "@type": "Thing", name: "Fluid dynamics" },
        { "@type": "Thing", name: "Latte art" },
      ],
      author: { "@type": "Person", name: SITE.author },
      image: `${SITE.url}${SITE.ogImage}`,
    },
  ],
} as const;
