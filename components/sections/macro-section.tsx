import { Fragment, type ReactNode } from "react";
import { SECTIONS } from "@/content/sections";
import { LayeringDemo } from "@/components/demos/layering-demo";
import { SensitivityDemo } from "@/components/demos/sensitivity-demo";
import { Reveal } from "@/components/ui/reveal";
import { RevealedParagraph } from "@/components/ui/revealed-paragraph";
import { ConceptCards } from "./concept-cards";
import { SectionShell } from "./section-shell";

const macro = SECTIONS.macro;

/**
 * The demo that illustrates each macro body paragraph, by paragraph index:
 * the sensitivity demo follows the "sensitivity to initial conditions" beat and
 * the layering demo follows the "double-diffusive convection" beat. Mapping the
 * demos to the copy here (rather than positional destructuring) keeps the two in
 * step and avoids an out-of-bounds break if the copy changes.
 */
const DEMO_FOR_PARAGRAPH: Record<number, ReactNode> = {
  1: <SensitivityDemo />,
  2: <LayeringDemo />,
};

/**
 * Section 4 — the macro level: how local rules self-organize into global
 * patterns, sensitivity to initial conditions (interactive demo), and
 * double-diffusive convection (the layered-latte illustration).
 */
export function MacroSection() {
  return (
    <SectionShell section={macro}>
      {macro.body.map((p, i) => (
        <Fragment key={p.text}>
          <RevealedParagraph paragraph={p} className={i > 0 ? "mt-10" : undefined} />
          {DEMO_FOR_PARAGRAPH[i] ? (
            <Reveal className="mt-6">{DEMO_FOR_PARAGRAPH[i]}</Reveal>
          ) : null}
        </Fragment>
      ))}

      {macro.concepts ? (
        <ConceptCards concepts={macro.concepts} intro={macro.conceptsIntro} />
      ) : null}
    </SectionShell>
  );
}
