import type { ReactNode } from "react";

const ESPRESSO = "#3a2412";
const RIM = "#ebe0d1";
const MILK = "#fff7eb";

/**
 * One labelled latte-art disc: an espresso/crema circle with a poured white
 * milk pattern, a name, and a one-line historical note.
 */
interface ArtCardProps {
  /** Pattern name (e.g. "Heart"). */
  name: string;
  /** Short historical note shown under the name. */
  note: string;
  /** Accessible description of the poured pattern. */
  label: string;
  /** The white milk pattern paths, drawn over the crema disc. */
  children: ReactNode;
}

function ArtCard({ name, note, label, children }: ArtCardProps) {
  return (
    <figure className="flex flex-col items-center text-center">
      <svg
        viewBox="0 0 100 100"
        className="h-28 w-28 sm:h-32 sm:w-32"
        role="img"
        aria-label={label}
      >
        <circle cx="50" cy="50" r="46" fill={ESPRESSO} />
        <circle
          cx="50"
          cy="50"
          r="46"
          fill="none"
          stroke={RIM}
          strokeWidth="2"
        />
        {children}
      </svg>
      <figcaption className="mt-3">
        <span className="text-espresso-ink block text-sm font-semibold">
          {name}
        </span>
        <span className="text-muted mt-0.5 block text-xs">{note}</span>
      </figcaption>
    </figure>
  );
}

/**
 * The three canonical latte-art patterns rendered as clean SVG illustrations for
 * the History section: the heart, the rosetta, and the tulip — the shapes the
 * section's copy traces from Schomer and Lupi. Gives History a visual anchor
 * (its only section otherwise being plain prose) without a heavy simulation.
 */
export function LatteArtTrio() {
  return (
    <div className="grid grid-cols-3 gap-4 sm:gap-6">
      <ArtCard
        name="Heart"
        note="Schomer's signature, 1989"
        label="A latte heart: a single filled white heart poured into the crema."
      >
        <path
          d="M50 41 C 46 34, 36 34, 36 43 C 36 52, 50 60, 50 64 C 50 60, 64 52, 64 43 C 64 34, 54 34, 50 41 Z"
          fill={MILK}
        />
      </ArtCard>

      <ArtCard
        name="Rosetta"
        note="Worked out in 1992"
        label="A rosetta: a symmetric fern of stacked leaves with a stem pulled down the center."
      >
        <path
          d="M50 24 C 50 46, 50 62, 50 78"
          fill="none"
          stroke={MILK}
          strokeWidth="3"
          strokeLinecap="round"
        />
        {[0, 1, 2, 3, 4].map((i) => {
          const y = 34 + i * 9;
          const w = 21 - i * 3;
          return (
            <path
              key={y}
              d={`M50 ${y} C ${50 - w} ${y + 2}, ${50 - w} ${y + 10}, 50 ${y + 9} C ${50 + w} ${y + 10}, ${50 + w} ${y + 2}, 50 ${y}`}
              fill={MILK}
              opacity={0.95}
            />
          );
        })}
      </ArtCard>

      <ArtCard
        name="Tulip"
        note="Stacked bulbs, pulled through"
        label="A tulip: stacked white bulbs of milk with a stem pulled through them."
      >
        <path
          d="M50 30 C 50 50, 50 64, 50 78"
          fill="none"
          stroke={MILK}
          strokeWidth="3"
          strokeLinecap="round"
        />
        {[0, 1, 2].map((i) => {
          const cy = 68 - i * 13;
          const r = 17 - i * 4;
          return (
            <path
              key={cy}
              d={`M${50 - r} ${cy} Q 50 ${cy + r}, ${50 + r} ${cy} Q 50 ${cy - r * 0.5}, ${50 - r} ${cy} Z`}
              fill={MILK}
              opacity={0.95}
            />
          );
        })}
        <path
          d="M42 34 Q 50 26, 58 34 Q 50 39, 42 34 Z"
          fill={MILK}
          opacity={0.95}
        />
      </ArtCard>
    </div>
  );
}
