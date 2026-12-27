import type { PourStatus } from "./stream";

/**
 * Props for the {@link PourStatusLine} component.
 */
interface PourStatusLineProps {
  /** What is happening in the cup. */
  status: PourStatus;
  /** The simulator sets this element's width as the cup fills. */
  fullnessRef: React.RefObject<HTMLDivElement | null>;
}

/**
 * Says what is happening in the cup and shows how full it is. The words tell a
 * visitor when the foam is up and it's time to swing. The bar is hidden from
 * screen readers because the words already cover it.
 */
export function PourStatusLine({ status, fullnessRef }: PourStatusLineProps) {
  return (
    <div className="mt-4">
      <p role="status" className="text-espresso-ink text-sm font-semibold">
        {status}
      </p>
      <div
        aria-hidden="true"
        className="bg-foam mt-2 h-2 overflow-hidden rounded-full"
      >
        <div ref={fullnessRef} className="bg-crema h-full w-0 rounded-full" />
      </div>
    </div>
  );
}
