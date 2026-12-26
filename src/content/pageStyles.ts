// The few styles RowdySearch adds to the pages it runs on, which can't use the sidebar's Tailwind
// classes.
export const SEARCH_BUTTON_CLASS = "rowdysearch-search-button";
export const TAB_CLASS = "rowdysearch-tab";

// Each button's usual color is set where the button is made (searchColumn.ts and sidebar.ts).
const SEARCH_BUTTON_HOVER = "#1b3a63"; // the registration sites' navy, a little lighter
const SEARCH_BUTTON_PRESSED = "#2a5288"; // lighter still
const TAB_HOVER = "#f97316"; // Tailwind's orange-500
const TAB_PRESSED = "#fb923c"; // Tailwind's orange-400

// Banner shows a tooltip copy of whatever is in a table cell you hover, which in a Search button's
// cell is just a second Search button. This hides those tooltips. ":has(x)" means "contains x".
const HIDE_TOOLTIP_COPIES = `[role="tooltip"]:has(.${SEARCH_BUTTON_CLASS}) { display: none !important; }`;

// Only what a button's own inline styles can't do is here: a lighter color while it's hovered or
// pressed. (!important wins over the buttons' own inline colors.)
const STYLES = `
  .${SEARCH_BUTTON_CLASS}:hover { background: ${SEARCH_BUTTON_HOVER} !important; }
  .${SEARCH_BUTTON_CLASS}:active { background: ${SEARCH_BUTTON_PRESSED} !important; }
  .${TAB_CLASS}:hover { background: ${TAB_HOVER} !important; }
  .${TAB_CLASS}:active { background: ${TAB_PRESSED} !important; }
  ${HIDE_TOOLTIP_COPIES}
`;

export function addPageStyles() {
  const style = document.createElement("style");
  style.textContent = STYLES;
  document.head.append(style);
}
