import { SECTIONS } from "@/content/sections";
import { LatteSimulator } from "@/components/simulator/latte-simulator";
import { Reveal } from "@/components/ui/reveal";
import { Prose } from "./prose";
import { SectionShell } from "./section-shell";

/**
 * Section 5 — the payoff: the interactive WebGL latte-pour simulator. Rendered
 * at a wider measure than the prose and set on an elevated, tinted "stage" with
 * an arrival cue, so it reads as the destination the whole scroll built toward —
 * not just another teaching demo.
 */
export function SimulatorSection() {
  return (
    <SectionShell section={SECTIONS.simulator} className="max-w-5xl">
      <div className="mx-auto max-w-2xl">
        <Prose body={SECTIONS.simulator.body} />
      </div>
      <Reveal className="mt-14">
        <div className="from-crema/15 ring-rim-shadow/15 relative rounded-[2rem] bg-gradient-to-b to-transparent p-2.5 shadow-2xl ring-1 sm:p-3">
          <span className="bg-crema text-milk absolute -top-3 left-1/2 z-10 -translate-x-1/2 rounded-full px-4 py-1 text-xs font-semibold tracking-wide shadow-md">
            Now you pour
          </span>
          <LatteSimulator />
        </div>
      </Reveal>
    </SectionShell>
  );
}
