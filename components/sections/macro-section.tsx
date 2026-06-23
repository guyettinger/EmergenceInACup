import { Fragment, type ReactNode } from "react";
import { SECTIONS } from "@/content/sections";
import { LaminarDemo } from "@/components/demos/laminar-demo";
import { LayeringDemo } from "@/components/demos/layering-demo";
import { SensitivityDemo } from "@/components/demos/sensitivity-demo";
import { Reveal } from "@/components/ui/reveal";
import { RevealedParagraph } from "@/components/ui/revealed-paragraph";
import { ConceptCards } from "./concept-cards";
import { SectionShell } from "./section-shell";

const macro = SECTIONS.macro;

/**
 * The visual that illustrates each macro body paragraph, keyed by paragraph
 * index: the laminar-flow illustration follows the "clean edge" beat (1), the
 * sensitivity demo follows the "initial conditions" beat (2), and the layering
 * demo follows the double-diffusive-convection beat (4). Mapping demos to copy
 * here (rather than positional destructuring) keeps the two in step and avoids
 * an out-of-bounds break if the copy changes.
 */
const DEMO_FOR_PARAGRAPH: Record<number, ReactNode> = {
  1: <LaminarDemo />,
  2: <SensitivityDemo />,
  4: <LayeringDemo />,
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
          <RevealedParagraph
            paragraph={p}
            className={i > 0 ? "mt-10" : undefined}
          />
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
