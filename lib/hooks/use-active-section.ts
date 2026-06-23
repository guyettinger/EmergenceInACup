"use client";

import { useEffect, useState } from "react";
import type { SectionId } from "@/content/sections/types";

/**
 * Tracks which section is currently most in view, for highlighting the
 * jump-to-section nav. Uses a single IntersectionObserver over the section
 * anchors.
 * @param ids - Section ids to observe, in document order.
 * @returns The id of the section currently considered active.
 */
export function useActiveSection(ids: SectionId[]): SectionId {
  const [active, setActive] = useState<SectionId>(ids[0]);

  useEffect(() => {
    const elements = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);

    if (elements.length === 0) return;

    const visible = new Map<string, number>();

    const computeActive = () => {
      // Bottom-of-page guard: the final section is often too short to ever
      // reach the detection band, so once the page is scrolled to the bottom
      // it can never win on intersection ratio. Force it active there.
      const atBottom =
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 2;
      if (atBottom) {
        setActive(ids[ids.length - 1]);
        return;
      }
      let bestId = ids[0];
      let bestRatio = -1;
      for (const [id, ratio] of visible) {
        if (ratio > bestRatio) {
          bestRatio = ratio;
          bestId = id as SectionId;
        }
      }
      setActive(bestId);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          visible.set(entry.target.id, entry.intersectionRatio);
        }
        computeActive();
      },
      { threshold: [0.15, 0.35, 0.55, 0.75], rootMargin: "-10% 0px -45% 0px" },
    );

    for (const el of elements) observer.observe(el);
    window.addEventListener("scroll", computeActive, { passive: true });
    window.addEventListener("resize", computeActive);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", computeActive);
      window.removeEventListener("resize", computeActive);
    };
  }, [ids]);

  return active;
}
