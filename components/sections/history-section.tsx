import { SECTIONS } from "@/content/sections";
import { Prose } from "./prose";
import { SectionShell } from "./section-shell";

const history = SECTIONS.history;

/**
 * Section 2 — a short, accessible history of latte art (kept simple).
 */
export function HistorySection() {
  return (
    <SectionShell section={history}>
      <Prose body={history.body} />
    </SectionShell>
  );
}
