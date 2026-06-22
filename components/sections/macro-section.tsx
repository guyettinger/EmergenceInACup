import { SECTIONS } from "@/content/sections";
import { LayeringDemo } from "@/components/demos/layering-demo";
import { SensitivityDemo } from "@/components/demos/sensitivity-demo";
import { CitationRefs } from "@/components/ui/citation-ref";
import { Reveal } from "@/components/ui/reveal";
import { ConceptCards } from "./concept-cards";
import { SectionShell } from "./section-shell";

const macro = SECTIONS.macro;

/**
 * Section 4 — the macro level: how local rules self-organize into global
 * patterns, sensitivity to initial conditions (interactive demo), and
 * double-diffusive convection (the layered-latte illustration).
 */
export function MacroSection() {
  const [intro, sensitivity, layering] = macro.body;

  return (
    <SectionShell section={macro}>
      <Reveal>
        <p className="text-lg leading-8 text-espresso-ink/90">
          {intro.text}
          {intro.cites ? <CitationRefs ids={intro.cites} /> : null}
        </p>
      </Reveal>

      <Reveal className="mt-10">
        <p className="text-lg leading-8 text-espresso-ink/90">
          {sensitivity.text}
          {sensitivity.cites ? <CitationRefs ids={sensitivity.cites} /> : null}
        </p>
      </Reveal>
      <Reveal className="mt-6">
        <SensitivityDemo />
      </Reveal>

      <Reveal className="mt-12">
        <p className="text-lg leading-8 text-espresso-ink/90">
          {layering.text}
          {layering.cites ? <CitationRefs ids={layering.cites} /> : null}
        </p>
      </Reveal>
      <Reveal className="mt-6">
        <LayeringDemo />
      </Reveal>

      {macro.concepts ? (
        <ConceptCards concepts={macro.concepts} intro={macro.conceptsIntro} />
      ) : null}
    </SectionShell>
  );
}
