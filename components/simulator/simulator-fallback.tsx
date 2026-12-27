/**
 * Props for the {@link SimulatorFallback} component.
 */
interface SimulatorFallbackProps {
  /** Short reason shown to the user (e.g. reduced motion, or no WebGL). */
  reason: string;
}

/**
 * A static, on-brand stand-in shown when the live WebGL simulator can't or
 * shouldn't run (no usable WebGL, or the user prefers reduced motion). Renders a
 * clean SVG latte with a poured rosetta so the page still reads beautifully.
 */
export function SimulatorFallback({ reason }: SimulatorFallbackProps) {
  return (
    <div className="border-foam bg-espresso flex aspect-square w-full flex-col items-center justify-center rounded-2xl border">
      <svg
        viewBox="0 0 200 200"
        className="h-3/4 w-3/4"
        role="img"
        aria-label="A latte with a poured leaf pattern in milk foam on espresso crema."
      >
        <circle cx="100" cy="100" r="92" fill="#3a2412" />
        <circle
          cx="100"
          cy="100"
          r="92"
          fill="none"
          stroke="#ebe0d1"
          strokeWidth="3"
        />
        {/* stem */}
        <path
          d="M100 40 C 100 90, 100 130, 100 165"
          stroke="#fff7eb"
          strokeWidth="4"
          fill="none"
          strokeLinecap="round"
        />
        {/* rosetta leaves */}
        {Array.from({ length: 7 }).map((_, i) => {
          const y = 60 + i * 14;
          const w = 42 - i * 4;
          return (
            <path
              key={y}
              d={`M100 ${y} C ${100 - w} ${y + 4}, ${100 - w} ${y + 18}, 100 ${y + 16} C ${100 + w} ${y + 18}, ${100 + w} ${y + 4}, 100 ${y}`}
              fill="#fff2dc"
              opacity={0.92}
            />
          );
        })}
      </svg>
      <p className="text-foam/80 mt-4 px-6 text-center text-sm">{reason}</p>
    </div>
  );
}
