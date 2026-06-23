import { SECTIONS } from "@/content/sections";
import { RevealedParagraph } from "@/components/ui/revealed-paragraph";
import { ConceptCards } from "./concept-cards";
import { Prose } from "./prose";
import { SectionShell } from "./section-shell";

const recap = SECTIONS.recap;

/**
 * Section 6 — recap: ties the simulator behavior back to the named concepts (a
 * card per concept, each pointing at where the learner just saw it) so they
 * leave able to explain emergence in plain words, then a closing send-off.
 */
export function RecapSection() {
  return (
    <SectionShell section={recap}>
      <Prose body={recap.body} />
      {recap.concepts ? (
        <ConceptCards concepts={recap.concepts} intro={recap.conceptsIntro} />
      ) : null}
      {recap.outro ? (
        <RevealedParagraph paragraph={recap.outro} className="mt-12" />
      ) : null}
    </SectionShell>
  );
}
