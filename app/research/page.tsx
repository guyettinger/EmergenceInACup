import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { MarkdownViewer } from "@/components/research/markdown-viewer";
import researchMarkdown from "@/content/research/latte-emergence.md";

export const metadata: Metadata = {
  title: "Validated Research — Emergence in a Cup",
  description:
    "The fact-checked research behind Emergence in a Cup: every scientific claim in the experience traces to a primary source documented here.",
};

/**
 * A minimal, readable reader page that renders the validated research doc
 * (content/research/latte-emergence.md) so curious readers can trace every
 * scientific claim back to its source.
 */
export default function ResearchPage() {
  return (
    <main className="min-h-full bg-cream">
      <div className="mx-auto w-full max-w-3xl px-6 py-12 sm:py-16">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm font-medium text-crema underline-offset-4 transition-colors hover:text-milk-rim hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Emergence in a Cup
        </Link>
        <article className="mt-8">
          <MarkdownViewer source={researchMarkdown} />
        </article>
      </div>
    </main>
  );
}
