"use client";

import { useReducedMotion } from "motion/react";

/**
 * Returns whether the user prefers reduced motion, defaulting to `false` until
 * resolved. A thin, app-stable wrapper over motion's hook so components import
 * from one place and never deal with its `null` initial value.
 * @returns `true` if reduced motion is preferred.
 */
export function usePrefersReducedMotion(): boolean {
  return useReducedMotion() ?? false;
}
