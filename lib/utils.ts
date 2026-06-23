import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Merge conditional class names and de-duplicate conflicting Tailwind
 * utilities (later classes win).
 * @param inputs - Class values (strings, arrays, or conditional objects).
 * @returns A single merged className string.
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/** CSS-pixel dimensions of a canvas plus the device pixel ratio applied to it. */
export interface CanvasSize {
  /** CSS-pixel width (what drawing code should use as the logical width). */
  width: number;
  /** CSS-pixel height (logical height for drawing code). */
  height: number;
  /** The applied device pixel ratio (capped at 2 for performance). */
  dpr: number;
}

/**
 * Resizes a canvas's backing store to match its CSS box at the device pixel
 * ratio (capped at 2). The caller scales its 2D context by the returned `dpr`
 * so drawing can use CSS-pixel coordinates.
 * @param canvas - The canvas to resize.
 * @returns The CSS-pixel size and the applied device pixel ratio.
 */
export function resizeCanvasForDPR(canvas: HTMLCanvasElement): CanvasSize {
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(rect.width * dpr);
  canvas.height = Math.round(rect.height * dpr);
  return { width: rect.width, height: rect.height, dpr };
}

/**
 * Observes an element's size and runs `onResize` whenever it changes.
 * @param element - The element to observe.
 * @param onResize - Called on every size change.
 * @returns A cleanup function that disconnects the observer.
 */
export function observeResize(
  element: Element,
  onResize: () => void,
): () => void {
  const observer = new ResizeObserver(onResize);
  observer.observe(element);
  return () => observer.disconnect();
}

/**
 * Observes whether an element intersects the viewport, calling `onChange` with
 * the current visibility. Useful for pausing offscreen work without triggering
 * React re-renders (unlike the {@link useInView} hook).
 * @param element - The element to observe.
 * @param onChange - Called with `true`/`false` as visibility changes.
 * @param options - Optional `IntersectionObserver` options (e.g. `threshold`).
 * @returns A cleanup function that disconnects the observer.
 */
export function observeVisibility(
  element: Element,
  onChange: (visible: boolean) => void,
  options?: IntersectionObserverInit,
): () => void {
  const observer = new IntersectionObserver(([entry]) => {
    onChange(entry.isIntersecting);
  }, options);
  observer.observe(element);
  return () => observer.disconnect();
}
