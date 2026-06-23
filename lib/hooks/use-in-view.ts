"use client";

import { useEffect, useState, type RefObject } from "react";

/**
 * Options controlling when {@link useInView} reports an element as in view.
 */
interface UseInViewOptions {
  /**
   * Margin around the root (viewport) when computing intersections. A negative
   * bottom value triggers slightly before the element is fully on screen so an
   * animation is already underway as it enters. Defaults to `"0px 0px -10% 0px"`.
   */
  rootMargin?: string;
  /** Intersection ratio at which the element counts as visible. Defaults to `0`. */
  threshold?: number;
  /**
   * When `true` (the default), reports `true` the first time the element enters
   * the viewport and stays `true` thereafter (the observer disconnects). When
   * `false`, tracks visibility continuously.
   */
  once?: boolean;
}

/**
 * Reports whether the referenced element has scrolled into the viewport, via a
 * single IntersectionObserver. Used to defer starting demo animations until the
 * user can actually see them.
 * @param ref - Ref to the element to observe (e.g. a demo's canvas).
 * @param options - Visibility tuning; see {@link UseInViewOptions}.
 * @returns `true` once the element is in view.
 */
export function useInView(
  ref: RefObject<Element | null>,
  options?: UseInViewOptions,
): boolean {
  const {
    rootMargin = "0px 0px -10% 0px",
    threshold = 0,
    once = true,
  } = options ?? {};
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          if (once) observer.disconnect();
        } else if (!once) {
          setInView(false);
        }
      },
      { rootMargin, threshold },
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, [ref, rootMargin, threshold, once]);

  return inView;
}
