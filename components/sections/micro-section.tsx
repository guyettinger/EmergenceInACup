import { SECTIONS } from "@/content/sections";
import { BuoyancyDemo } from "@/components/demos/buoyancy-demo";
import { Reveal } from "@/components/ui/reveal";
import { ConceptCards } from "./concept-cards";
import { Prose } from "./prose";
import { SectionShell } from "./section-shell";

const micro = SECTIONS.micro;

/**
 * Section 3 — the micro level: the "agents" (microfoam, crema) and the simple
 * local rules they obey, paired with the buoyancy self-organization demo.
 */
export function MicroSection() {
  return (
    <SectionShell section={micro}>
      <Prose body={micro.body} />
      <Reveal className="mt-10">
        <BuoyancyDemo />
      </Reveal>
      {micro.concepts ? (
        <ConceptCards concepts={micro.concepts} intro={micro.conceptsIntro} />
      ) : null}
    </SectionShell>
  );
}
