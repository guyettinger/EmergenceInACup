import { SECTIONS } from "@/content/sections";
import { LatteSimulator } from "@/components/simulator/latte-simulator";
import { Prose } from "./prose";
import { SectionShell } from "./section-shell";

/**
 * Section 5 — the payoff: the interactive WebGL latte-pour simulator, rendered
 * at a wider measure than the prose so it has room to breathe.
 */
export function SimulatorSection() {
  return (
    <SectionShell section={SECTIONS.simulator} className="max-w-5xl">
      <div className="mx-auto max-w-2xl">
        <Prose body={SECTIONS.simulator.body} />
      </div>
      <div className="mt-10">
        <LatteSimulator />
      </div>
    </SectionShell>
  );
}
