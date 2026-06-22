import { SECTIONS } from "@/content/sections";
import { Prose } from "./prose";
import { SectionShell } from "./section-shell";

/**
 * Section 2 — a short, accessible history of latte art (kept simple).
 */
export function HistorySection() {
  return (
    <SectionShell section={SECTIONS.history}>
      <Prose body={SECTIONS.history.body} />
    </SectionShell>
  );
}
