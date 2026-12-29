import { SECTIONS } from "@/content/sections";
import { cn } from "@/lib/utils";
import { CitationRefs } from "@/components/ui/citation-ref";
import { Reveal } from "@/components/ui/reveal";
import { BODY_TEXT } from "@/components/ui/revealed-paragraph";

const hero = SECTIONS.hero;

/**
 * The opening hook. Full-height, big type, a one-line promise, and a quiet
 * scroll cue — establishes the "emergence in a cup" idea immediately.
 */
export function Hero() {
  return (
    <section
      id={hero.id}
      aria-labelledby="hero-title"
      className="relative flex min-h-[92vh] flex-col items-center justify-center px-6 text-center"
    >
      <Reveal>
        <p className="text-crema text-sm font-semibold tracking-[0.3em] uppercase">
          {hero.kicker}
        </p>
      </Reveal>
      <Reveal delay={0.1}>
        <h1
          id="hero-title"
          className="text-espresso-ink mt-5 max-w-4xl text-4xl font-bold tracking-tight text-balance sm:text-6xl"
        >
          {hero.title}
        </h1>
      </Reveal>
      {hero.lede ? (
        <Reveal delay={0.2}>
          <p className="text-muted mt-5 text-xl sm:text-2xl">{hero.lede}</p>
        </Reveal>
      ) : null}
      <Reveal delay={0.3}>
        <div className="mt-8 max-w-xl space-y-4">
          {hero.body.map((p) => (
            <p key={p.text} className={cn("relative", BODY_TEXT)}>
              {p.text}
              {p.cites ? <CitationRefs ids={p.cites} /> : null}
            </p>
          ))}
        </div>
      </Reveal>
      <Reveal delay={0.5}>
        <a
          href="#history"
          className="text-crema mt-12 inline-flex flex-col items-center gap-1 text-sm font-medium"
        >
          Start scrolling
          <span aria-hidden className="animate-bounce text-lg">
            ↓
          </span>
        </a>
      </Reveal>
    </section>
  );
}
