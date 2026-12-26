// useLookup() is how any component in the sidebar gets what LookupProvider shares (LookupValue
// below).
// This is kept apart from LookupProvider.tsx because a file that exports a component should export
// nothing else, or `npm run dev` can't swap in the component when you save it.
import { createContext, useContext } from "react";
import type { Page } from "../page.ts";
import type { SearchIndex } from "../searcher.ts";
import type { Professor } from "../utils/gradeData.ts";

type LookupValue = {
  // The page on screen, and moving between pages
  page: Page;
  canGoBack: boolean;
  goBack: () => void;
  goHome: () => void;
  openPage: (page: Page) => void;
  openProfessor: (professorName: string) => void;
  openClass: (professorName: string, courseCode: string) => void;
  openCourse: (courseCode: string) => void;
  updateSearch: (query: string) => void; // changes the search page you're on, without adding a page

  // The professor data, loaded once by useGradeData
  professors: Record<string, Professor>; // by name, like "Sean Beatty"
  searchIndex: SearchIndex;

  // Analytical Mode
  isAnalyticsOpen: boolean;
  openAnalytics: () => void;
  closeAnalytics: () => void;
};

// null until LookupProvider fills it in.
export const LookupContext = createContext<null | LookupValue>(null);

export function useLookup() {
  const lookupContext = useContext(LookupContext);
  if (lookupContext == null) throw new Error("useLookup must be used inside LookupProvider");

  return lookupContext;
}
