/**
 * A calm SVG illustration of a layered latte: a tall glass whose contents settle
 * into stable horizontal bands. It anchors the double-diffusive-convection idea
 * visually without needing a full simulation. Purely decorative/illustrative, so
 * it is marked aria-hidden and paired with explanatory copy nearby.
 */
export function LayeredLatte() {
  const bands = [
    "#2a1709",
    "#3c2412",
    "#5a3a1f",
    "#7a5230",
    "#9c7048",
    "#c0936a",
    "#dcbb96",
    "#efdcc2",
  ];

  return (
    <div className="flex justify-center">
      <svg
        viewBox="0 0 160 220"
        className="h-56 w-auto"
        role="img"
        aria-label="A tall glass of café latte separated into stable horizontal layers, dark coffee at the bottom fading to pale milk foam at the top."
      >
        <defs>
          <clipPath id="glass-clip">
            <path d="M40 20 L120 20 L112 196 Q112 204 104 204 L56 204 Q48 204 48 196 Z" />
          </clipPath>
        </defs>
        <g clipPath="url(#glass-clip)">
          {bands.map((c, i) => (
            <rect
              key={c}
              x="36"
              y={196 - (i + 1) * 22}
              width="88"
              height="24"
              fill={c}
            />
          ))}
        </g>
        {/* Glass outline */}
        <path
          d="M40 20 L120 20 L112 196 Q112 204 104 204 L56 204 Q48 204 48 196 Z"
          fill="none"
          stroke="#594738"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <ellipse
          cx="80"
          cy="20"
          rx="40"
          ry="6"
          fill="none"
          stroke="#594738"
          strokeWidth="2.5"
        />
      </svg>
    </div>
  );
}
