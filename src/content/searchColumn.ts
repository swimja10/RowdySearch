// Adds a "RowdySearch" column with a Search button on every row of a registration table.
// Each button opens that row's professor and class in the sidebar.
import type { CourseSection } from "../page.ts";
import { SEARCH_BUTTON_CLASS } from "./pageStyles.ts";
import { openSidebar, showInSidebar } from "./sidebar.ts";

const COLUMN_TITLE = "RowdySearch";
const SITE_NAVY = "#0c2340"; // The registration sites' own button color

// Gets one of a row's cells by its column's title, like cellUnder("Instructor"). For a title the
// table doesn't have, it gives undefined (the type doesn't say so). Readers don't check for that:
// they fail, and the button's click handler in searchButtonForRow catches it.
export type CellFinder = (columnTitle: string) => HTMLTableCellElement;

// Works out which section a row is from its cells. Each site's table needs its own.
// It gives a Promise because one of them (bannerSummary.ts) has to ask Banner's server and wait.
export type SectionReader = (cellUnder: CellFinder) => Promise<CourseSection>;

export type SearchableTable = {
  columns: string[]; // column titles that tell this kind of table apart from the rest
  readSection: SectionReader;
  // One of the site's own columns to put the buttons in, renamed RowdySearch, for tables with no
  // room for another column. Without one, the buttons get a new column at the end of the table.
  takeOverColumn?: string;
};

export function tablesWithColumns(neededTitles: string[]): HTMLTableElement[] {
  return [...document.querySelectorAll("table")].filter((table) => {
    const titles = columnTitles(table);
    return neededTitles.every((title) => titles.includes(title));
  });
}

export function addSearchButtons(
  table: HTMLTableElement,
  { readSection, takeOverColumn }: SearchableTable,
) {
  if (takeOverColumn === undefined) addColumn(table, readSection);
  else fillColumn(table, takeOverColumn, readSection);
}

// Adds a RowdySearch column at the end of the table. This runs again on every page change, so it
// counts cells to tell what is already done: a header or course row with as many cells as the site
// has columns doesn't have our cell yet, and one with more does. A row with fewer spans the table.
function addColumn(table: HTMLTableElement, readSection: SectionReader) {
  // The "!" tells TypeScript the header is there: tablesWithColumns only finds tables with one.
  const headerRow = table.tHead!.rows[0];
  const siteTitles = columnTitles(table).filter((title) => title !== COLUMN_TITLE);
  // The last column that has a title (Banner's Summary table ends with one that has none).
  const columnToCopyStyleFrom = siteTitles.findLastIndex((title) => title !== "");

  const isMissingOurHeader = headerRow.cells.length === siteTitles.length;
  if (isMissingOurHeader) {
    headerRow.append(cellLike(headerRow.cells[columnToCopyStyleFrom], COLUMN_TITLE));
  }

  for (const body of table.tBodies) {
    for (const row of body.rows) {
      const isCourseRowWithoutButton = row.cells.length === siteTitles.length;
      const isSpanningRow = row.cells.length < siteTitles.length;

      if (isCourseRowWithoutButton) {
        const cell = cellLike(row.cells[columnToCopyStyleFrom], "");
        cell.append(searchButtonForRow(row, siteTitles, readSection));
        row.append(cell);
      } else if (isSpanningRow) {
        stretchAcrossTable(row, siteTitles.length + 1);
      }
    }
  }
}

// Puts the buttons in one of the site's own columns and renames it RowdySearch. Whatever the site
// keeps in that column stays there, under the button. Like addColumn, this runs on every page
// change.
function fillColumn(table: HTMLTableElement, takenTitle: string, readSection: SectionReader) {
  const titles = columnTitles(table);
  // After the first run the column is already renamed, so look for either title.
  const buttonColumn = titles.findIndex((title) => title === takenTitle || title === COLUMN_TITLE);
  if (buttonColumn === -1) return;

  retitle(table.tHead!.rows[0].cells[buttonColumn], takenTitle, COLUMN_TITLE);

  for (const body of table.tBodies) {
    for (const row of body.rows) {
      // No cell is added here, so a course row always has one cell per column, and counting
      // can't tell whether it has its button. Look for the button.
      const isCourseRow = row.cells.length === titles.length;
      if (!isCourseRow) continue;

      const cell = row.cells[buttonColumn];
      const hasButton = cell.querySelector(`.${SEARCH_BUTTON_CLASS}`) !== null;
      if (!hasButton) cell.prepend(searchButtonForRow(row, titles, readSection));
    }
  }
}

function columnTitles(table: HTMLTableElement): string[] {
  const headerRow = table.tHead?.rows[0];
  if (!headerRow) return [];

  return [...headerRow.cells].map((cell) => cell.textContent!.trim());
}

function searchButtonForRow(
  row: HTMLTableRowElement,
  titles: string[],
  readSection: SectionReader,
) {
  const cellUnder: CellFinder = (columnTitle) => row.cells[titles.indexOf(columnTitle)];

  const button = styledSearchButton();
  button.addEventListener("click", async () => {
    try {
      showInSidebar(await readSection(cellUnder));
    } catch (error) {
      // The site changed this table in a way we can't read. Still open the sidebar, so you can
      // search.
      console.warn("RowdySearch: couldn't read this row.", error);
      openSidebar();
    }
  });
  return button;
}

// Changes a header cell's title, leaving the rest of the cell (like Banner's resize handle) alone.
// One of Banner's header cells:
//   <th><div title="Linked Sections">Linked Sections</div><div class="sort-handle"></div></th>
function retitle(headerCell: HTMLTableCellElement, from: string, to: string) {
  // The title may be nested anywhere in the cell. A TreeWalker steps through every piece of text
  // in it.
  const textNodes = document.createTreeWalker(headerCell, NodeFilter.SHOW_TEXT);
  while (textNodes.nextNode()) {
    const textNode = textNodes.currentNode;
    if (textNode.textContent!.trim() !== from) continue;

    textNode.textContent = to;
    // Banner shows the title as a tooltip too.
    if (textNode.parentElement?.title === from) textNode.parentElement.title = to;
  }
}

// Widens the last cell of a spanning row, like "Title: Calculus I", so the row covers our column
// too.
function stretchAcrossTable(row: HTMLTableRowElement, columnCount: number) {
  let columnsCovered = 0;
  for (const cell of row.cells) columnsCovered += cell.colSpan;

  const lastCell = row.cells[row.cells.length - 1];
  if (lastCell && columnsCovered < columnCount) lastCell.colSpan += columnCount - columnsCovered;
}

// A new cell with `template`'s tag (<th> or <td>) and CSS classes, so our column fits in with the
// site's.
function cellLike(template: HTMLTableCellElement, text: string) {
  const cell = document.createElement(template.tagName.toLowerCase()) as HTMLTableCellElement;
  cell.className = template.className;
  cell.textContent = text;
  return cell;
}

function styledSearchButton() {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = "Search";
  button.className = SEARCH_BUTTON_CLASS;
  // The hover and pressed colors are in pageStyles.ts, because inline styles can't say ":hover".
  Object.assign(button.style, {
    padding: "4px 12px",
    border: "none",
    borderRadius: "4px",
    background: SITE_NAVY,
    color: "white",
    font: "inherit",
    cursor: "pointer",
    transition: "background-color 0.15s",
  });
  return button;
}
