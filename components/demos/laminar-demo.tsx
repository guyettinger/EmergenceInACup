import { DemoFigure } from "@/components/ui/demo-figure";

/**
 * One labelled flow cell — a small SVG contrasting how milk meets coffee. Used
 * twice below for the laminar vs. turbulent comparison.
 */
interface FlowCellProps {
  /** Heading shown above the cell. */
  title: string;
  /** Whether to draw the smooth, layered (laminar) flow or the churned one. */
  laminar: boolean;
  /** Short caption shown beneath the cell. */
  note: string;
}

function FlowCell({ title, laminar, note }: FlowCellProps) {
  return (
    <div className="flex-1">
      <p className="text-espresso-ink mb-2 text-center text-xs font-semibold tracking-wide uppercase">
        {title}
      </p>
      <svg
        viewBox="0 0 160 110"
        className="block h-auto w-full rounded-xl"
        aria-hidden
      >
        <rect x="0" y="0" width="160" height="110" rx="10" fill="#2a1a0e" />
        <clipPath id={laminar ? "laminar-clip" : "turbulent-clip"}>
          <rect x="0" y="0" width="160" height="110" rx="10" />
        </clipPath>
        <g clipPath={`url(#${laminar ? "laminar-clip" : "turbulent-clip"})`}>
          {laminar
            ? // Smooth, parallel sheets gliding past each other: a clean
              // boundary between pale milk on top and dark coffee below.
              [18, 30, 42, 54].map((y, i) => (
                <path
                  key={y}
                  d={`M-5 ${y} C 40 ${y - 4}, 120 ${y + 4}, 165 ${y}`}
                  fill="none"
                  stroke="#f3e3cc"
                  strokeWidth={i === 3 ? 3 : 4}
                  strokeLinecap="round"
                  opacity={0.92 - i * 0.12}
                />
              ))
            : // Churning eddies: milk and coffee fold into each other, so no
              // clean edge survives — a muddy blend.
              [
                "M-5 40 C 30 10, 45 70, 80 45 S 130 12, 165 46",
                "M-5 64 C 35 95, 55 30, 86 66 S 132 92, 165 58",
                "M-5 26 C 40 55, 70 18, 96 44 S 140 70, 165 30",
              ].map((d, i) => (
                <path
                  key={d}
                  d={d}
                  fill="none"
                  stroke="#cbb08a"
                  strokeWidth={4}
                  strokeLinecap="round"
                  opacity={0.75 - i * 0.12}
                />
              ))}
        </g>
      </svg>
      <p className="text-muted mt-2 text-center text-xs">{note}</p>
    </div>
  );
}

/**
 * A small, static side-by-side illustration of laminar vs. turbulent flow for
 * the Macro section: a gentle pour keeps milk and coffee gliding past in smooth,
 * separate sheets (a clean edge survives), while a rough pour churns them into a
 * muddy blend. Purely illustrative — labelled an analogy in the copy, not a
 * cited measurement — so it stays static and is hidden from assistive tech
 * behind the figure's text.
 */
export function LaminarDemo() {
  return (
    <DemoFigure
      captionClassName="text-sm text-muted"
      caption="Laminar flow is the calm, layered motion that lets a poured edge hold instead of smearing — the visual analogy behind a crisp heart or rosetta."
    >
      <div className="flex items-stretch gap-4 px-4 pt-4 pb-1">
        <FlowCell
          title="Laminar"
          laminar
          note="Smooth sheets slide past — the edge holds."
        />
        <FlowCell
          title="Turbulent"
          laminar={false}
          note="Churning folds mix it — the edge is lost."
        />
      </div>
    </DemoFigure>
  );
}
