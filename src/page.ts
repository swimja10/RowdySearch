// Types shared by the sidebar, the scripts on the registration pages (content/), background.ts
// and the website (site/). A "Page" is a screen inside the sidebar. "The web page" below is the
// website the sidebar sits on.

// Every page the sidebar can show. Code checks page.type to know which fields a page has.
export type Page =
  | { type: "search"; query: string }
  | { type: "professor"; professorName: string }
  | { type: "class"; professorName: string; courseCode: string }
  | { type: "course"; courseCode: string };

// What analytical mode can compare: a professor, a course, or one professor's class.
// These are the same things the sidebar has pages for, so it's every Page except search
// (Exclude takes the search option out of Page). Not a course's subject, like "MAT".
export type ComparedItem = Exclude<Page, { type: "search" }>;

// What the sidebar (utils/hostPage.ts) asks the web page it sits on (content/sidebar.ts) to do:
// cover the whole screen for Analytical Mode (or shrink back), or close the sidebar.
// The key is our own name, so these can't be mixed up with other scripts' messages on that page.
export type SidebarMessage =
  { rowdySearch: "fullScreen"; isFullScreen: boolean } | { rowdySearch: "close" };

// What clicking RowdySearch's icon in Chrome's toolbar (background.ts) tells the web page.
export type ToolbarMessage = "toggleSidebar";

// One registration table row, sent to the sidebar by its Search button.
export type CourseSection = {
  // "Beatty, Sean Padraic": last name, a comma, then given names, the way the registration sites
  // show it. It must be written that way, because utils/pageForSection.ts splits it at the comma.
  instructor: string;
  courseCode: string; // "MAT 1213"
};
