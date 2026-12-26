import { useEffect, useRef, useState } from "react";
import { animate, stagger, utils } from "animejs";
import { Button } from "../Button.tsx";
import { Footer } from "../Footer.tsx";
import { Section } from "../Section.tsx";
import { VennIcon } from "../VennIcon.tsx";
import { ComparingList } from "./ComparingList.tsx";
import { ComparisonTable } from "./ComparisonTable.tsx";
import { GradeDistributionChart } from "./GradeDistributionChart.tsx";
import { MedianChart } from "./MedianChart.tsx";
import { ProfessorReviews } from "./ProfessorReviews.tsx";
import { ItemPicker } from "./ItemPicker.tsx";
import { useLookup } from "../../context/useLookup.ts";
import type { ComparedItem } from "../../page.ts";
import { askPageForFullScreen } from "../../utils/hostPage.ts";
import {
  describeSeries,
  isAdded,
  MAX_SERIES,
  seriesFor,
  withItemAdded,
} from "../../utils/series.ts";
import { itemKey, itemsToStartWith } from "../../utils/comparedItems.ts";

// The full screen view for comparing professors and courses with charts.
// (utils/series.ts explains the words item and series.)
export function AnalyticsMode() {
  const { page, professors, searchIndex, openPage, closeAnalytics } = useLookup();
  const gradeData = { professors, searchIndex };

  // What is being compared. It starts from the open page: useState runs the function on the
  // first render only.
  const [seriesList, setSeriesList] = useState(() => seriesFor(itemsToStartWith(page, gradeData)));
  // The sidebar's width, for the panel to grow out of and shrink back into. The app is in an
  // iframe, so window.innerWidth is that iframe's width: the sidebar's now, the screen's once
  // slideIn has it stretched.
  const [sidebarWidth] = useState(() => window.innerWidth);
  const panelRef = useRef<HTMLDivElement>(null);
  // The opening movement, as a Promise that finishes when the panel has opened. (A ref can keep any
  // value between renders.) Closing waits for it, so the panel never moves two ways at once.
  const openingMovement = useRef<Promise<void> | null>(null);
  // True once closing has started, so a second click can't start it again.
  const isClosing = useRef(false);

  const seriesData = seriesList.map((series) => describeSeries(series, gradeData));

  // The ! says panelRef.current can't be null here: effects and clicks come after the panel is
  // on the page.
  useEffect(() => {
    openingMovement.current = slideIn(panelRef.current!);
  }, []);

  // After slideOut has shrunk the panel and the web page has shrunk the sidebar back,
  // closeAnalytics() makes App.tsx show the sidebar again.
  async function handleClose() {
    if (isClosing.current) return;
    isClosing.current = true;

    await openingMovement.current;
    await slideOut(panelRef.current!, sidebarWidth);
    closeAnalytics();
  }

  // Clicking a name changes the sidebar's page (out of sight for now), then closes Analytical
  // Mode to show it.
  function openInSidebar(item: ComparedItem) {
    openPage(item);
    handleClose();
  }

  function addItem(item: ComparedItem) {
    setSeriesList((current) => withItemAdded(current, item));
  }

  function removeSeries(key: string) {
    setSeriesList((current) => current.filter((series) => itemKey(series.item) !== key));
  }

  // The panel is pinned to the screen's right edge, where the sidebar is, so getting wider
  // spreads it to the left. Every part marked data-reveal starts invisible (opacity-0) until
  // slideIn, below, fades it in.
  return (
    <div
      ref={panelRef}
      className="fixed inset-y-0 right-0 overflow-y-auto bg-zinc-900 text-zinc-100"
      style={{ width: sidebarWidth }}>
      <div className="flex min-h-full flex-col gap-6 p-6">
        <header data-reveal className="flex items-center justify-between gap-4 opacity-0">
          <h1 className="flex items-center gap-3 text-2xl font-bold">
            <VennIcon className="h-8 w-12 text-orange-500" />
            Analytical Mode
          </h1>
          <Button variant="secondary" onClick={handleClose}>
            ✕ Close
          </Button>
        </header>

        <div className="grid gap-6 lg:grid-cols-[20rem_1fr]">
          <aside data-reveal className="flex flex-col gap-6 opacity-0">
            <ComparingList
              seriesData={seriesData}
              onRemove={removeSeries}
              onClear={() => setSeriesList([])}
              onOpen={openInSidebar}
            />
            <ItemPicker
              canAddMore={seriesList.length < MAX_SERIES}
              isAdded={(item) => isAdded(seriesList, item)}
              onAdd={addItem}
            />
          </aside>

          <main data-reveal className="flex min-w-0 flex-col gap-8 opacity-0">
            {seriesData.length === 0 ? (
              <p className="py-24 text-center text-zinc-500">
                Search on the left to add professors, courses, or one professor's class to compare.
              </p>
            ) : (
              <>
                <Section title="Grade distribution">
                  <GradeDistributionChart seriesData={seriesData} />
                </Section>
                <Section title="Median Grade">
                  <MedianChart seriesData={seriesData} />
                </Section>
                <Section title="Side by side">
                  <ComparisonTable seriesData={seriesData} onOpen={openInSidebar} />
                </Section>
                <Section title="What students say">
                  <ProfessorReviews seriesData={seriesData} onOpen={openInSidebar} />
                </Section>
              </>
            )}
          </main>
        </div>

        <div data-reveal className="mt-auto opacity-0">
          <Footer />
        </div>
      </div>
    </div>
  );
}

// The two movements below use anime.js (https://animejs.com/documentation):
//   animate(elements, {...}) moves styles to new values (or [from, to]) over `duration`
//     milliseconds, and can be awaited. An "out" ease starts fast and slows to a stop; an "in"
//     ease is the reverse.
//   utils.set(elements, {...}) changes styles right away, with no movement.
//   stagger(80), as a delay, starts each element 80 milliseconds after the one before it.

// Opening: the web page stretches the sidebar across the screen (see utils/hostPage.ts), the panel
// grows to cover it, then its parts slide up and fade in one after another.
async function slideIn(panel: HTMLElement) {
  const parts = panel.querySelectorAll("[data-reveal]");
  utils.set(parts, { translateY: 24 }); // 24px too low, so they can slide up into place at the end

  const sidebarWidth = panel.offsetWidth; // the panel is still as wide as the sidebar
  await askPageForFullScreen(true);
  await animate(panel, {
    width: [`${sidebarWidth}px`, `${window.innerWidth}px`],
    duration: 500,
    ease: "outQuart",
  });
  // Keep covering the screen if the window is resized later.
  panel.style.width = "100%";
  // The charts were drawn while the panel was still narrow. Plotly re-fits its charts when the
  // window resizes, so tell it the window "resized" now that the panel is full size.
  window.dispatchEvent(new Event("resize"));

  // Not awaited, so Close doesn't have to wait for this fade-in. If Close was pressed during the
  // opening, some parts may still be fading in while the panel closes. That's harmless: it is gone
  // right after.
  animate(parts, { opacity: 1, translateY: 0, delay: stagger(80), duration: 400, ease: "outQuad" });
}

// The reverse: fade the parts out, shrink back to the sidebar's width, then give the screen back.
// (Widths say "px": the panel's width is "100%" by now, so a plain number would be read as %.)
async function slideOut(panel: HTMLElement, sidebarWidth: number) {
  await animate(panel.querySelectorAll("[data-reveal]"), { opacity: 0, duration: 150 });
  await animate(panel, {
    width: [`${panel.offsetWidth}px`, `${sidebarWidth}px`],
    duration: 400,
    ease: "inQuart",
  });
  await askPageForFullScreen(false);
}
