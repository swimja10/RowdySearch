import { useEffect, useState } from "react";
import { ComparingList } from "../../../src/components/analytics/ComparingList.tsx";
import { ComparisonTable } from "../../../src/components/analytics/ComparisonTable.tsx";
import { GradeDistributionChart } from "../../../src/components/analytics/GradeDistributionChart.tsx";
import { MedianChart } from "../../../src/components/analytics/MedianChart.tsx";
import { ProfessorReviews } from "../../../src/components/analytics/ProfessorReviews.tsx";
import { ItemPicker } from "../../../src/components/analytics/ItemPicker.tsx";
import { Button } from "../../../src/components/Button.tsx";
import { Section } from "../../../src/components/Section.tsx";
import { Problem } from "../../../src/components/StatusScreen.tsx";
import { LookupContext } from "../../../src/context/useLookup.ts";
import type { Page, ComparedItem } from "../../../src/page.ts";
import { copyText } from "../../../src/utils/clipboard.ts";
import { emptyGradeCounts } from "../../../src/utils/grades.ts";
import {
  describeSeries,
  isAdded,
  MAX_SERIES,
  seriesFor,
  withItemAdded,
  type Series,
  type SeriesData,
} from "../../../src/utils/series.ts";
import { professorNameOf, itemKey, itemLabel } from "../../../src/utils/comparedItems.ts";
import { compareUrl, decodeItems, pageUrl } from "./address.ts";
import { BoxPlotChart } from "./BoxPlotChart.tsx";
import { createStore, type CompareStore } from "./store.ts";

// The words the extension's code uses here:
//   ComparedItem  a professor, a course, or one professor's class (src/page.ts)
//   Series        a ComparedItem with its color on the charts (src/utils/series.ts)
//   SeriesData    a Series with the numbers the charts draw (src/utils/series.ts)

type CompareAppProps = {
  indexUrl: string; // the search's slim index
  // "MAT" -> the address of the data file MAT's courses are in. A "subject" is the letters of a
  // course code.
  fileOfSubject: Record<string, string>;
};

const COPIED_LABEL_MS = 2000;

// Analytical Mode on the site. Everything it draws except BoxPlotChart is the extension's own
// (src/components/analytics), so a change to one of those shows in the sidebar too.
// First it loads the list of every professor and course (the search's index), then the real
// numbers for whatever is being compared.
// pages/compare.astro puts it on the page with client:only, so it's only ever drawn in the
// browser, never while the site is built: it reads the address. Its props never change.
export default function CompareApp({ indexUrl, fileOfSubject }: CompareAppProps) {
  const [store, setStore] = useState<CompareStore | null>(null);
  const [failed, setFailed] = useState(false);
  const [tries, setTries] = useState(0); // how many times Try again was clicked

  useEffect(() => {
    // False once this effect has been replaced by a newer run, or CompareApp is off the page. An
    // answer that arrives after that is ignored.
    let isCurrent = true;
    createStore(indexUrl, fileOfSubject)
      .then((made) => {
        if (isCurrent) setStore(made);
      })
      .catch((error) => {
        console.error("RowdySearch: Analytical Mode couldn't load its list of professors.", error);
        if (isCurrent) setFailed(true);
      });
    return () => {
      isCurrent = false;
    };
    // `tries` isn't read in here. It's on the list so that Try again runs this effect again.
  }, [indexUrl, fileOfSubject, tries]);

  function tryAgain() {
    setFailed(false);
    setTries((count) => count + 1);
  }

  if (store !== null) return <Comparison store={store} />;
  if (failed) {
    return (
      <Problem
        message="Analytical Mode couldn't load. Check your connection and try again."
        onRetry={tryAgain}
      />
    );
  }
  return <p className="py-12 text-center text-zinc-500">Loading Analytical Mode…</p>;
}

type ComparisonProps = {
  store: CompareStore;
};

function Comparison({ store }: ComparisonProps) {
  // Given a function, useState runs it only on the first draw: the address is read once, at the
  // start.
  const [seriesList, setSeriesList] = useState(() => seriesFor(itemsInAddress(store)));
  // The store isn't React state: it fills in its data in place, which React can't see. Adding 1
  // to this counter each time a data file arrives makes React draw again. Its value is never read.
  const [, setArrivals] = useState(0);
  // The keys of series whose data failed.
  const [couldNotLoad, setCouldNotLoad] = useState<string[]>([]);
  const [tries, setTries] = useState(0); // how many times Try again was clicked
  const [isCopied, setIsCopied] = useState(false);

  const gradeData = { professors: store.professors, searchIndex: store.searchIndex };

  // The address always says what's being compared, so it can be bookmarked or shared as it is.
  // replaceState changes the address bar without loading a page or adding a step for Back.
  useEffect(() => {
    const items = seriesList.map((series) => series.item);
    window.history.replaceState(null, "", compareUrl(items, store.slugOf));
  }, [seriesList, store]);

  // Download the real numbers for anything on the list that doesn't have them yet.
  // (`isCurrent` and `tries` work as they do in CompareApp above.)
  useEffect(() => {
    let isCurrent = true;
    for (const { item } of seriesList) {
      if (store.isLoaded(item)) continue;
      const key = itemKey(item);
      store
        .load(item)
        .then(() => {
          if (!isCurrent) return;
          setCouldNotLoad((keys) => keys.filter((each) => each !== key));
          setArrivals((count) => count + 1);
        })
        .catch((error) => {
          console.error(`RowdySearch: couldn't load the data for ${itemLabel(item)}.`, error);
          if (isCurrent) setCouldNotLoad((keys) => (keys.includes(key) ? keys : [...keys, key]));
        });
    }
    return () => {
      isCurrent = false;
    };
  }, [seriesList, store, tries]);

  // Everything on the list, for the list itself. Only what has its numbers goes on the charts.
  const allSeries = seriesList.map((series) => {
    if (store.isLoaded(series.item)) return describeSeries(series, gradeData);
    return stillLoading(series);
  });
  const loadedSeries = allSeries.filter((series) => store.isLoaded(series.item));
  // What isn't loaded is still on its way or has failed (and stays failed while Try again runs).
  const notLoaded = allSeries.filter((series) => !store.isLoaded(series.item));
  const failedLabels = notLoaded
    .filter((series) => couldNotLoad.includes(series.key))
    .map((series) => series.label);
  const stillLoadingCount = notLoaded.length - failedLabels.length;

  // A name anywhere in Analytical Mode goes to that professor's, course's, or class's own page.
  function open(item: ComparedItem) {
    window.location.href = pageUrl(item, store.slugOf);
  }

  async function copyLink() {
    const wasCopied = await copyText(window.location.href);
    if (!wasCopied) return;
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), COPIED_LABEL_MS);
  }

  // What the extension's components get from useLookup() (src/context/useLookup.ts). It was
  // made for the sidebar, and TypeScript wants every field of it, used here or not.
  const lookup = {
    // The data. It's all that the components on this page read from here today.
    professors: store.professors,
    searchIndex: store.searchIndex,

    // Opening a page works here too: it goes to that page on the site.
    openPage: (page: Page) => {
      if (page.type !== "search") open(page);
    },
    openProfessor: (professorName: string) => open({ type: "professor", professorName }),
    openClass: (professorName: string, courseCode: string) => {
      open({ type: "class", professorName, courseCode });
    },
    openCourse: (courseCode: string) => open({ type: "course", courseCode }),

    // The rest is for the sidebar's own pages and Back button, which the site doesn't have, so
    // it does nothing here. `as const` keeps "search" as that exact word, as a Page needs.
    page: { type: "search" as const, query: "" },
    canGoBack: false,
    isAnalyticsOpen: true,
    openAnalytics: () => {},
    closeAnalytics: () => {},
    goBack: () => {},
    goHome: () => {},
    updateSearch: () => {},
  };

  // On wide screens the list and the picker are a column 20rem wide on the left, with the charts
  // beside it. On narrow ones they stack. In React 19 a context is used as its own provider tag.
  return (
    <LookupContext value={lookup}>
      <div className="grid gap-6 lg:grid-cols-[20rem_1fr]">
        <aside className="flex flex-col gap-6">
          <ComparingList
            seriesData={allSeries}
            onRemove={(key) => {
              setSeriesList((current) => current.filter((series) => itemKey(series.item) !== key));
            }}
            onClear={() => setSeriesList([])}
            onOpen={open}
          />
          {seriesList.length > 0 && (
            <Button variant="secondary" className="self-start text-sm" onClick={copyLink}>
              {isCopied ? "Copied!" : "Copy a link to this comparison"}
            </Button>
          )}
          <ItemPicker
            canAddMore={seriesList.length < MAX_SERIES}
            isAdded={(item) => isAdded(seriesList, item)}
            onAdd={(item) => setSeriesList((current) => withItemAdded(current, item))}
          />
        </aside>

        <div className="flex min-w-0 flex-col gap-8">
          {failedLabels.length > 0 && (
            <Problem
              message={`Couldn't load the data for ${failedLabels.join(", ")}.`}
              onRetry={() => setTries((count) => count + 1)}
            />
          )}
          {stillLoadingCount > 0 && (
            <p className="text-sm text-zinc-500">Loading {stillLoadingCount} more…</p>
          )}

          {seriesList.length === 0 && (
            <p className="py-24 text-center text-zinc-500">
              Search to add professors, courses, or one professor's class to compare.
            </p>
          )}
          {loadedSeries.length > 0 && (
            <>
              <Section title="Grade distribution">
                <GradeDistributionChart seriesData={loadedSeries} />
              </Section>
              <Section title="Median Grade">
                <MedianChart seriesData={loadedSeries} />
              </Section>
              <Section title="Grade spread">
                <BoxPlotChart seriesData={loadedSeries} />
              </Section>
              <Section title="Side by side">
                <ComparisonTable seriesData={loadedSeries} onOpen={open} />
              </Section>
              <Section title="What students say">
                <ProfessorReviews seriesData={loadedSeries} onOpen={open} />
              </Section>
            </>
          )}
        </div>
      </div>
    </LookupContext>
  );
}

// What the address says to compare, at most as many as there are chart colors.
function itemsInAddress(store: CompareStore): ComparedItem[] {
  const text = new URLSearchParams(window.location.search).get("s") ?? "";
  const items = decodeItems(text, store.nameOfSlug, store.exists);
  return withoutRepeats(items).slice(0, MAX_SERIES);
}

function withoutRepeats(items: ComparedItem[]): ComparedItem[] {
  const keysSeen = new Set<string>();
  const once: ComparedItem[] = [];
  for (const item of items) {
    const key = itemKey(item);
    if (keysSeen.has(key)) continue;
    keysSeen.add(key);
    once.push(item);
  }
  return once;
}

// A series whose numbers haven't arrived: its name and color for the list, and nothing to chart.
function stillLoading({ item, color }: Series): SeriesData {
  return {
    item,
    key: itemKey(item),
    label: itemLabel(item),
    color,
    grades: emptyGradeCounts(),
    bluebook: { instructor: null, course: null, sectionCount: 0 },
    professorName: professorNameOf(item),
    rating: null,
    courseGpa: null,
  };
}
