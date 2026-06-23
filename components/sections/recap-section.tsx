import { SECTIONS } from "@/content/sections";
import { Prose } from "./prose";
import { SectionShell } from "./section-shell";

const recap = SECTIONS.recap;

/**
 * Section 6 — recap: ties the simulator behavior back to the named concepts so
 * the learner leaves able to explain emergence in plain words.
 */
export function RecapSection() {
  return (
    <SectionShell section={recap}>
      <Prose body={recap.body} />
    </SectionShell>
  );
}
