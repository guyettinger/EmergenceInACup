import type { ReactNode } from "react";
import type { SectionContent } from "@/content/sections/types";
import { Reveal } from "@/components/ui/reveal";
import { cn } from "@/lib/utils";

/**
 * Props for the {@link SectionShell} component.
 */
interface SectionShellProps {
  /** The section's structured content (id, kicker, title, lede). */
  section: SectionContent;
  /** Section body / interactive content. */
  children: ReactNode;
  /** Optional extra classes for the section element. */
  className?: string;
}

/**
 * Consistent landmark, anchor, and heading scaffolding for a content section.
 * Provides the semantic `<section>` with its anchor id, an eyebrow kicker, the
 * title, and an optional lede — keeping spacing and hierarchy uniform.
 */
export function SectionShell({
  section,
  children,
  className,
}: SectionShellProps) {
  return (
    <section
      id={section.id}
      aria-labelledby={`${section.id}-title`}
      className={cn(
        "mx-auto w-full max-w-3xl scroll-mt-24 px-6 py-24 sm:py-28",
        className,
      )}
    >
      <Reveal>
        <p className="text-crema text-sm font-semibold tracking-[0.2em] uppercase">
          {section.kicker}
        </p>
        <h2
          id={`${section.id}-title`}
          className="text-espresso-ink mt-3 text-3xl font-bold tracking-tight sm:text-4xl"
        >
          {section.title}
        </h2>
        {section.lede ? (
          <p className="text-muted mt-4 text-lg sm:text-xl">{section.lede}</p>
        ) : null}
      </Reveal>
      <div className="mt-8">{children}</div>
    </section>
  );
}
