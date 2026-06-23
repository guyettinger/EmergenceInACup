"use client";

import { motion, useScroll, useSpring } from "motion/react";
import { NAV_SECTIONS } from "@/content/sections";
import type { SectionId } from "@/content/sections/types";
import { useActiveSection } from "@/lib/hooks/use-active-section";
import { usePrefersReducedMotion } from "@/lib/hooks/use-prefers-reduced-motion";
import { cn } from "@/lib/utils";

const NAV_IDS: SectionId[] = NAV_SECTIONS.map((s) => s.id);

/**
 * Persistent navigation: a slim scroll-progress bar plus a jump-to-section
 * control (vertical dots on desktop, a labelled row on small screens). Lets a
 * user jump directly to any section and shows where they are.
 */
export function SectionNav() {
  const active = useActiveSection(NAV_IDS);
  const reduced = usePrefersReducedMotion();
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 30,
    restDelta: 0.001,
  });

  return (
    <>
      {/* Scroll progress bar */}
      <motion.div
        aria-hidden
        className="bg-crema fixed inset-x-0 top-0 z-50 h-1 origin-left"
        style={reduced ? undefined : { scaleX: progress }}
      />

      {/* Desktop: vertical dot rail */}
      <nav
        aria-label="Sections"
        className="fixed top-1/2 right-5 z-40 hidden -translate-y-1/2 lg:block"
      >
        <ul className="flex flex-col gap-3">
          {NAV_SECTIONS.map((s) => {
            const isActive = s.id === active;
            return (
              <li key={s.id}>
                <a
                  href={`#${s.id}`}
                  aria-current={isActive ? "location" : undefined}
                  className="group flex items-center justify-end gap-2"
                >
                  <span
                    className={cn(
                      "text-xs font-medium opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100",
                      isActive ? "text-crema opacity-100" : "text-muted",
                    )}
                  >
                    {s.navLabel}
                  </span>
                  <span
                    className={cn(
                      "block size-2.5 rounded-full border transition-colors",
                      isActive
                        ? "border-crema bg-crema"
                        : "border-rim-shadow/70 group-hover:border-crema bg-transparent",
                    )}
                  />
                </a>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Mobile / tablet: horizontal pill bar */}
      <nav
        aria-label="Sections"
        className="border-foam bg-milk/90 fixed inset-x-0 bottom-0 z-40 border-t backdrop-blur lg:hidden"
      >
        <ul className="mx-auto flex max-w-3xl items-center justify-between gap-1 overflow-x-auto px-2 py-2">
          {NAV_SECTIONS.map((s) => {
            const isActive = s.id === active;
            return (
              <li key={s.id}>
                <a
                  href={`#${s.id}`}
                  aria-current={isActive ? "location" : undefined}
                  className={cn(
                    "block rounded-full px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors",
                    isActive
                      ? "bg-crema text-milk"
                      : "text-muted hover:bg-foam/60",
                  )}
                >
                  {s.navLabel}
                </a>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
