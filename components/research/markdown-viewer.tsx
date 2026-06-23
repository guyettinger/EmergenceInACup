import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

/**
 * Props for {@link MarkdownViewer}.
 */
interface MarkdownViewerProps {
  /** Raw Markdown (GFM) source to render. */
  source: string;
}

/**
 * Renders a relative-vs-external aware anchor. External links open in a new tab
 * with safe `rel`; in-app/relative links stay in the current tab.
 */
function MarkdownLink({
  href,
  children,
}: {
  href?: string;
  children?: React.ReactNode;
}) {
  const isExternal = !!href && /^https?:\/\//.test(href);
  return (
    <a
      href={href}
      className="font-medium text-crema underline decoration-foam underline-offset-2 transition-colors hover:text-milk-rim"
      {...(isExternal
        ? { target: "_blank", rel: "noopener noreferrer" }
        : {})}
    >
      {children}
    </a>
  );
}

/**
 * Tailwind-styled element map for {@link ReactMarkdown}. Uses the espresso/latte
 * tokens with generous spacing for long-form reading comfort. Class names are
 * complete and static (no runtime concatenation).
 */
const MARKDOWN_COMPONENTS: Components = {
  h1: ({ children }) => (
    <h1 className="mt-2 mb-6 text-3xl font-bold tracking-tight text-espresso-ink sm:text-4xl">
      {children}
    </h1>
  ),
  h2: ({ children }) => (
    <h2 className="mt-12 mb-4 border-b border-foam pb-2 text-2xl font-semibold tracking-tight text-espresso-ink">
      {children}
    </h2>
  ),
  h3: ({ children }) => (
    <h3 className="mt-8 mb-3 text-xl font-semibold text-espresso-ink">
      {children}
    </h3>
  ),
  p: ({ children }) => (
    <p className="my-4 text-base leading-7 text-espresso-ink">{children}</p>
  ),
  ul: ({ children }) => (
    <ul className="my-4 list-disc space-y-2 pl-6 text-espresso-ink marker:text-crema">
      {children}
    </ul>
  ),
  ol: ({ children }) => (
    <ol className="my-4 list-decimal space-y-2 pl-6 text-espresso-ink marker:text-crema">
      {children}
    </ol>
  ),
  li: ({ children }) => <li className="leading-7">{children}</li>,
  a: MarkdownLink,
  strong: ({ children }) => (
    <strong className="font-semibold text-espresso-ink">{children}</strong>
  ),
  em: ({ children }) => <em className="italic">{children}</em>,
  blockquote: ({ children }) => (
    <blockquote className="my-6 border-l-4 border-crema bg-milk/60 py-2 pr-4 pl-4 text-muted italic">
      {children}
    </blockquote>
  ),
  hr: () => <hr className="my-10 border-t border-foam" />,
  code: ({ children }) => (
    <code className="rounded bg-foam px-1.5 py-0.5 font-mono text-[0.9em] text-crema-deep">
      {children}
    </code>
  ),
  pre: ({ children }) => (
    <pre className="my-6 overflow-x-auto rounded-lg bg-espresso p-4 font-mono text-sm text-cream">
      {children}
    </pre>
  ),
  table: ({ children }) => (
    <div className="my-6 overflow-x-auto rounded-lg border border-foam">
      <table className="w-full border-collapse text-left text-sm">
        {children}
      </table>
    </div>
  ),
  thead: ({ children }) => (
    <thead className="bg-milk text-espresso-ink">{children}</thead>
  ),
  th: ({ children }) => (
    <th className="border-b border-foam px-4 py-2 font-semibold">{children}</th>
  ),
  td: ({ children }) => (
    <td className="border-b border-foam px-4 py-2 align-top text-espresso-ink">
      {children}
    </td>
  ),
};

/**
 * Renders GFM Markdown (headings, tables, blockquotes, links, lists) as
 * styled, readable in-app content. Server-renderable — no client JS required.
 * @param props - The {@link MarkdownViewerProps}.
 */
export function MarkdownViewer({ source }: MarkdownViewerProps) {
  return (
    <ReactMarkdown remarkPlugins={[remarkGfm]} components={MARKDOWN_COMPONENTS}>
      {source}
    </ReactMarkdown>
  );
}
