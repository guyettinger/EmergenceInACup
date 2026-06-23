import Link from "next/link";
import { ArrowRight } from "lucide-react";

/**
 * The site footer: a full-bleed dark-coffee band with light text, visually
 * distinct from the lighter article bands above it. Closes the experience and
 * points readers to the validated research doc rendered at `/research`.
 */
export function SiteFooter() {
  return (
    <footer className="bg-espresso text-foam w-full">
      <div className="mx-auto w-full max-w-3xl px-6 py-12 sm:py-16">
        <p className="text-foam/80 text-sm leading-7">
          Built as an interactive lens on emergent dynamics. Every scientific
          claim traces to a fact-checked, primary source.
        </p>
        <Link
          href="/research"
          className="text-specular decoration-foam/50 hover:text-milk hover:decoration-milk mt-4 inline-flex items-center gap-2 text-base font-medium underline underline-offset-4 transition-colors"
        >
          Read the validated research
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </footer>
  );
}
