import { SECTIONS } from "@/content/sections";
import { LatteArtTrio } from "@/components/demos/latte-art-trio";
import { Reveal } from "@/components/ui/reveal";
import { Prose } from "./prose";
import { SectionShell } from "./section-shell";

const history = SECTIONS.history;

/**
 * Section 2 — a short, accessible history of latte art, anchored by the three
 * canonical patterns (heart, rosetta, tulip) the copy describes.
 */
export function HistorySection() {
  return (
    <SectionShell section={history}>
      <Prose body={history.body} />
      <Reveal className="mt-10">
        <LatteArtTrio />
      </Reveal>
    </SectionShell>
  );
}
