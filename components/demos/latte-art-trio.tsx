import Image from "next/image";

/** A single canonical latte-art pattern, illustrated with a CC/PD photo. */
interface ArtPhoto {
  /** Local image path under /public. */
  src: string;
  /** Pattern name (e.g. "Heart"). */
  name: string;
  /** Short historical note shown under the name. */
  note: string;
  /** Alt text describing the poured pattern. */
  alt: string;
  /** Photographer credit (required for the CC BY-SA images). */
  author: string;
  /** Short license label (e.g. "CC BY-SA 4.0", "CC0"). */
  license: string;
  /** Wikimedia Commons file page, linked from the credit. */
  sourceUrl: string;
}

/**
 * The three canonical patterns, illustrated with public-domain / Creative
 * Commons photos from Wikimedia Commons (downloaded into /public/images). Each
 * carries the attribution its license requires.
 */
const PHOTOS: ArtPhoto[] = [
  {
    src: "/images/latte-heart.jpg",
    name: "Heart",
    note: "Schomer's signature, 1989",
    alt: "A café latte with a poured milk-foam heart on espresso crema.",
    author: "Fastily",
    license: "CC BY-SA 4.0",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Heart_Latte_Art_1_2017-04-10.jpg",
  },
  {
    src: "/images/latte-rosetta.jpg",
    name: "Rosetta",
    note: "Worked out in 1992",
    alt: "A latte with a symmetric rosetta — a fern of stacked leaves — poured in milk foam.",
    author: "Maxstein5",
    license: "CC BY-SA 4.0",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Latte_art_%22Rosetta%22.jpg",
  },
  {
    src: "/images/latte-tulip.jpg",
    name: "Tulip",
    note: "Stacked bulbs, pulled through",
    alt: "A flat white with a stacked tulip latte-art pattern in milk foam.",
    author: "Maxstein5",
    license: "CC BY-SA 4.0",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Flat_white_with_an_example_of_a_%22Tulip.%22.jpg",
  },
];

/**
 * The three canonical latte-art patterns — heart, rosetta, and tulip — shown as
 * round, cup-cropped photos for the History section. Gives the section a real
 * visual anchor (its only section otherwise being plain prose) and ties directly
 * to the patterns the copy traces from Schomer and Lupi.
 */
export function LatteArtTrio() {
  return (
    <div className="grid grid-cols-3 gap-4 sm:gap-6">
      {PHOTOS.map((p) => (
        <figure key={p.name} className="flex flex-col items-center text-center">
          <div className="border-foam relative aspect-square w-full overflow-hidden rounded-full border shadow-sm">
            <Image
              src={p.src}
              alt={p.alt}
              fill
              sizes="(min-width: 640px) 15rem, 30vw"
              className="object-cover"
            />
          </div>
          <figcaption className="mt-3">
            <span className="text-espresso-ink block text-sm font-semibold">
              {p.name}
            </span>
            <span className="text-muted mt-0.5 block text-xs">{p.note}</span>
            <a
              href={p.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-muted/80 hover:text-crema mt-1 block text-[10px] underline-offset-2 hover:underline"
            >
              Photo: {p.author} / {p.license}
            </a>
          </figcaption>
        </figure>
      ))}
    </div>
  );
}
