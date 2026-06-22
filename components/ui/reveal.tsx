"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";
import { usePrefersReducedMotion } from "@/lib/hooks/use-prefers-reduced-motion";

/**
 * Props for the {@link Reveal} component.
 */
interface RevealProps {
  /** Content to reveal on scroll into view. */
  children: ReactNode;
  /** Optional stagger delay in seconds. */
  delay?: number;
  /** Optional className passthrough. */
  className?: string;
}

/**
 * Fades and lifts its children into view as they enter the viewport. Under
 * `prefers-reduced-motion` it renders statically with no animation.
 */
export function Reveal({ children, delay = 0, className }: RevealProps) {
  const reduced = usePrefersReducedMotion();

  if (reduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -15% 0px" }}
      transition={{ duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}
