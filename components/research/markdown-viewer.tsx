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
      className="text-crema decoration-foam hover:text-milk-rim font-medium underline underline-offset-2 transition-colors"
      {...(isExternal ? { target: "_blank", rel: "noopener noreferrer" } : {})}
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
    <h1 className="text-espresso-ink mt-2 mb-6 text-3xl font-bold tracking-tight sm:text-4xl">
      {children}
    </h1>
  ),
  h2: ({ children }) => (
    <h2 className="border-foam text-espresso-ink mt-12 mb-4 border-b pb-2 text-2xl font-semibold tracking-tight">
      {children}
    </h2>
  ),
  h3: ({ children }) => (
    <h3 className="text-espresso-ink mt-8 mb-3 text-xl font-semibold">
      {children}
    </h3>
  ),
  p: ({ children }) => (
    <p className="text-espresso-ink my-4 text-base leading-7">{children}</p>
  ),
  ul: ({ children }) => (
    <ul className="text-espresso-ink marker:text-crema my-4 list-disc space-y-2 pl-6">
      {children}
    </ul>
  ),
  ol: ({ children }) => (
    <ol className="text-espresso-ink marker:text-crema my-4 list-decimal space-y-2 pl-6">
      {children}
    </ol>
  ),
  li: ({ children }) => <li className="leading-7">{children}</li>,
  a: MarkdownLink,
  strong: ({ children }) => (
    <strong className="text-espresso-ink font-semibold">{children}</strong>
  ),
  em: ({ children }) => <em className="italic">{children}</em>,
  blockquote: ({ children }) => (
    <blockquote className="border-crema bg-milk/60 text-muted my-6 border-l-4 py-2 pr-4 pl-4 italic">
      {children}
    </blockquote>
  ),
  hr: () => <hr className="border-foam my-10 border-t" />,
  code: ({ children }) => (
    <code className="bg-foam text-crema-deep rounded px-1.5 py-0.5 font-mono text-[0.9em]">
      {children}
    </code>
  ),
  pre: ({ children }) => (
    <pre className="bg-espresso text-cream my-6 overflow-x-auto rounded-lg p-4 font-mono text-sm">
      {children}
    </pre>
  ),
  table: ({ children }) => (
    <div className="border-foam my-6 overflow-x-auto rounded-lg border">
      <table className="w-full border-collapse text-left text-sm">
        {children}
      </table>
    </div>
  ),
  thead: ({ children }) => (
    <thead className="bg-milk text-espresso-ink">{children}</thead>
  ),
  th: ({ children }) => (
    <th className="border-foam border-b px-4 py-2 font-semibold">{children}</th>
  ),
  td: ({ children }) => (
    <td className="border-foam text-espresso-ink border-b px-4 py-2 align-top">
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
