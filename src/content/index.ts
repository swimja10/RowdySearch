// Runs on UTSA's two registration sites, Schedule Planner (utsa.collegescheduler.com) and Banner
// (.../StudentRegistrationSsb), and on any other page once you click RowdySearch's icon in Chrome's
// toolbar (see background.ts). The build (vite.config.ts) turns it and its imports into
// dist/content.js.
import {
  BANNER_RESULTS_BUTTON_COLUMN,
  BANNER_RESULTS_COLUMNS,
  readBannerResultsSection,
} from "./bannerSearchResults.ts";
import { BANNER_SUMMARY_COLUMNS, readBannerSection } from "./bannerSummary.ts";
import { addPageStyles } from "./pageStyles.ts";
import { SCHEDULE_PLANNER_COLUMNS, readSchedulePlannerSection } from "./schedulePlanner.ts";
import { addSearchButtons, tablesWithColumns, type SearchableTable } from "./searchColumn.ts";
import { addSidebar } from "./sidebar.ts";

// The kinds of table that get Search buttons. A table on the page is one of these kinds when its
// header has all of that kind's column titles. To support another, copy schedulePlanner.ts and add
// it here. Its reader has to give the instructor as "Last, First", which is what the sidebar
// expects (see CourseSection in page.ts). (A new site also has to be added to "content_scripts" in
// manifest.json.)
const SEARCHABLE_TABLES: SearchableTable[] = [
  { columns: SCHEDULE_PLANNER_COLUMNS, readSection: readSchedulePlannerSection },
  { columns: BANNER_SUMMARY_COLUMNS, readSection: readBannerSection },
  {
    columns: BANNER_RESULTS_COLUMNS,
    readSection: readBannerResultsSection,
    takeOverColumn: BANNER_RESULTS_BUTTON_COLUMN,
  },
];

// Tables that something went wrong in, so each one is only reported once (this runs on every
// change). A WeakSet is a Set that lets a table be forgotten once the site takes it off the page.
// It is made before the first addAllSearchButtons() below, which already needs it.
const brokenTables = new WeakSet<HTMLTableElement>();

addPageStyles();
addSidebar();
addAllSearchButtons();
// The sites build their tables after the page loads, so look again whenever the page changes: a
// MutationObserver calls its function each time elements are added or removed (childList) anywhere
// inside <body> (subtree). Our own buttons set it off too, which is fine: rows that have one are
// left alone.
new MutationObserver(addAllSearchButtons).observe(document.body, {
  childList: true,
  subtree: true,
});

function addAllSearchButtons() {
  for (const searchableTable of SEARCHABLE_TABLES) {
    for (const table of tablesWithColumns(searchableTable.columns)) {
      // A table laid out in a way we don't expect is skipped; the other tables still get buttons.
      try {
        addSearchButtons(table, searchableTable);
      } catch (error) {
        if (!brokenTables.has(table)) {
          console.warn("RowdySearch: couldn't add Search buttons to a table.", error);
        }
        brokenTables.add(table);
      }
    }
  }
}
