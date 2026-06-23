import { SectionNav } from "@/components/nav/section-nav";
import { LatteLayer } from "@/components/sections/latte-layer";
import { Hero } from "@/components/sections/hero";
import { HistorySection } from "@/components/sections/history-section";
import { MicroSection } from "@/components/sections/micro-section";
import { MacroSection } from "@/components/sections/macro-section";
import { SimulatorSection } from "@/components/sections/simulator-section";
import { RecapSection } from "@/components/sections/recap-section";
import { SiteFooter } from "@/components/sections/site-footer";

/**
 * The single scroll-driven page: a guided presentation from hook → history →
 * micro → macro → the live simulator → recap, with a persistent jump nav.
 */
export default function Home() {
  return (
    <>
      <SectionNav />
      <main
        id="main"
        tabIndex={-1}
        className="flex w-full flex-col pb-20 lg:pb-0"
      >
        <LatteLayer layer="foam">
          <Hero />
        </LatteLayer>
        <LatteLayer layer="milk">
          <HistorySection />
        </LatteLayer>
        <LatteLayer layer="milk-2">
          <MicroSection />
        </LatteLayer>
        <LatteLayer layer="crema">
          <MacroSection />
        </LatteLayer>
        <LatteLayer layer="crema-2">
          <SimulatorSection />
        </LatteLayer>
        <LatteLayer layer="espresso">
          <RecapSection />
        </LatteLayer>
      </main>
      <SiteFooter />
    </>
  );
}
