import { useEffect, useState, type ReactNode } from "react";
import { LookupContext } from "./useLookup.ts";
import type { GradeData } from "../hooks/useGradeData.ts";
import type { CourseSection, Page } from "../page.ts";
import { pageForSection } from "../utils/pageForSection.ts";

type LookupProviderProps = {
  gradeData: GradeData;
  children: ReactNode;
};

const HOME_PAGE: Page = { type: "search", query: "" };

// Remembers every page you opened, so Back works like it does in a browser. It also hands every
// component inside it the professor data and whether Analytical Mode is open (see useLookup.ts).
export function LookupProvider({ gradeData, children }: LookupProviderProps) {
  // Every page opened so far, oldest first. The last one is the page on screen.
  const [pages, setPages] = useState<Page[]>([HOME_PAGE]);
  const [isAnalyticsOpen, setIsAnalyticsOpen] = useState(false);

  // A Search button on a registration page opens the sidebar straight to one class: showInSidebar
  // in content/sidebar.ts puts the button's row (a CourseSection) after "#" in the sidebar's address,
  // URL-encoded, like
  //   index.html#{"instructor":"Beatty, Sean Padraic","courseCode":"MAT 1213"}
  // The browser fires "hashchange" each time that part of the address changes.
  useEffect(() => {
    function openSectionFromAddress() {
      if (window.location.hash === "") return;

      // A garbled address is skipped, leaving the sidebar on the page it was on.
      try {
        const section = readSection(window.location.hash.slice(1));
        const page = pageForSection(section, gradeData.searchIndex);
        // The same two steps as openPage() below, written out. Calling openPage would mean adding
        // it to the [...] list at the end, and then the effect could run again on every draw.
        setPages((openPages) => [...openPages, page]);
        window.scrollTo(0, 0);
      } catch (error) {
        console.warn("RowdySearch: couldn't open the section in the address.", error);
      }
      // Clear the "#" part, or clicking the same Search button again wouldn't change the address
      // (no "hashchange"). replaceState does it without reloading the sidebar. Its first two
      // arguments aren't needed here.
      const addressWithoutHash = window.location.pathname + window.location.search;
      window.history.replaceState(null, "", addressWithoutHash);
    }

    openSectionFromAddress();
    window.addEventListener("hashchange", openSectionFromAddress);
    return () => window.removeEventListener("hashchange", openSectionFromAddress);
  }, [gradeData.searchIndex]); // the data is loaded once, so this effect runs once

  // `update` takes the open pages and returns the new list. Going to another page starts it at
  // the top.
  function changePages(update: (openPages: Page[]) => Page[]) {
    setPages(update);
    window.scrollTo(0, 0);
  }

  function openPage(page: Page) {
    changePages((openPages) => [...openPages, page]);
  }

  // Typing in the search box changes the page you're on, without scrolling it to the top.
  function replaceCurrentPage(page: Page) {
    setPages((openPages) => [...openPages.slice(0, -1), page]);
  }

  function goBack() {
    changePages((openPages) => (openPages.length > 1 ? openPages.slice(0, -1) : openPages));
  }

  // Start over from the home page, like opening the sidebar fresh.
  function goHome() {
    changePages(() => [HOME_PAGE]);
  }

  const currentPage = pages[pages.length - 1];

  // React 19: drawing a context like this hands `value` to every component inside it.
  // (Older code writes <LookupContext.Provider>.) Components read it with useLookup().
  return (
    <LookupContext
      value={{
        page: currentPage,
        canGoBack: pages.length > 1,
        goBack,
        goHome,
        openPage,
        openProfessor: (professorName) => openPage({ type: "professor", professorName }),
        openClass: (professorName, courseCode) =>
          openPage({ type: "class", professorName, courseCode }),
        openCourse: (courseCode) => openPage({ type: "course", courseCode }),
        updateSearch: (query) => replaceCurrentPage({ type: "search", query }),
        professors: gradeData.professors,
        searchIndex: gradeData.searchIndex,
        isAnalyticsOpen,
        openAnalytics: () => setIsAnalyticsOpen(true),
        closeAnalytics: () => setIsAnalyticsOpen(false),
      }}>
      {children}
    </LookupContext>
  );
}

// The part of the address after "#": a CourseSection (page.ts), as JSON. Throws when it isn't
// one.
function readSection(text: string): CourseSection {
  const section = JSON.parse(decodeURIComponent(text));
  if (typeof section?.instructor !== "string" || typeof section?.courseCode !== "string") {
    throw new Error(`Not a section: ${text}`);
  }
  return section;
}
