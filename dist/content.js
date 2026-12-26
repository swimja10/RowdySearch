//#region src/content/bannerSearchResults.ts
var BANNER_RESULTS_COLUMNS = [
	"Subj",
	"Crse",
	"Instructor"
];
var BANNER_RESULTS_BUTTON_COLUMN = "Linked Sections";
async function readBannerResultsSection(cellUnder) {
	return {
		instructor: primaryInstructor(cellUnder("Instructor")),
		courseCode: `${cellUnder("Subj").textContent.trim()} ${cellUnder("Crse").textContent.trim()}`
	};
}
function primaryInstructor(instructorCell) {
	const nameLinks = [...instructorCell.querySelectorAll("a")];
	return (nameLinks.find((link) => link.nextSibling?.textContent?.includes("Primary")) ?? nameLinks[0])?.textContent?.trim() ?? "";
}
//#endregion
//#region src/content/bannerSummary.ts
var BANNER_SUMMARY_COLUMNS = [
	"Title",
	"Details",
	"CRN"
];
var FACULTY_URL = "/StudentRegistrationSsb/ssb/searchResults/getFacultyMeetingTimes";
async function readBannerSection(cellUnder) {
	const courseCode = cellUnder("Details").textContent.split(",")[0].trim();
	const crn = cellUnder("CRN").textContent.trim();
	const term = (cellUnder("Title").querySelector("a")?.dataset.attributes ?? "").split(",")[0];
	return {
		instructor: await instructorOf(term, crn),
		courseCode
	};
}
async function instructorOf(term, crn) {
	try {
		const instructors = (await (await fetch(`${FACULTY_URL}?term=${term}&courseReferenceNumber=${crn}`, { headers: { "X-Synchronizer-Token": synchronizerToken() } })).json()).fmt.flatMap((meetingTime) => meetingTime.faculty);
		return (instructors.find((instructor) => instructor.primaryIndicator) ?? instructors[0])?.displayName ?? "";
	} catch {
		return "";
	}
}
function synchronizerToken() {
	return document.querySelector("meta[name=\"synchronizerToken\"]")?.content ?? "";
}
//#endregion
//#region src/content/pageStyles.ts
var SEARCH_BUTTON_CLASS = "rowdysearch-search-button";
var TAB_CLASS = "rowdysearch-tab";
var STYLES = `
  .${SEARCH_BUTTON_CLASS}:hover { background: #1b3a63 !important; }
  .${SEARCH_BUTTON_CLASS}:active { background: #2a5288 !important; }
  .${TAB_CLASS}:hover { background: #f97316 !important; }
  .${TAB_CLASS}:active { background: #fb923c !important; }
  ${`[role="tooltip"]:has(.${SEARCH_BUTTON_CLASS}) { display: none !important; }`}
`;
function addPageStyles() {
	const style = document.createElement("style");
	style.textContent = STYLES;
	document.head.append(style);
}
//#endregion
//#region src/content/schedulePlanner.ts
var SCHEDULE_PLANNER_COLUMNS = [
	"Subject",
	"Course",
	"Instructor"
];
async function readSchedulePlannerSection(cellUnder) {
	const instructorCell = cellUnder("Instructor");
	const firstInstructor = instructorCell.querySelector("span") ?? instructorCell;
	const subject = cellUnder("Subject").textContent.trim();
	const courseNumber = cellUnder("Course").textContent.trim();
	return {
		instructor: firstInstructor.textContent.trim(),
		courseCode: `${subject} ${courseNumber}`
	};
}
//#endregion
//#region src/content/sidebar.ts
var SIDEBAR_URL = chrome.runtime.getURL("dist/index.html");
var SIDEBAR_WIDTH = "420px";
var SIDEBAR_SHADOW = "-4px 0 16px rgba(0, 0, 0, 0.4)";
var SIDEBAR_BACKGROUND = "#18181b";
var ON_TOP_OF_EVERYTHING = "2147483647";
var TAB_TITLE = "RowdySearch";
var sidebar = createSidebar();
var sidebarTab = createSidebarTab();
function addSidebar() {
	sidebarTab.addEventListener("click", toggleSidebar);
	window.addEventListener("message", handleSidebarMessage);
	chrome.runtime.onMessage.addListener(handleToolbarMessage);
	document.body.append(sidebar, sidebarTab);
}
function openSidebar() {
	loadSidebarIfNeeded();
	setSidebarOpen(true);
}
function showInSidebar(section) {
	sidebar.src = `${SIDEBAR_URL}#${encodeURIComponent(JSON.stringify(section))}`;
	setSidebarOpen(true);
}
function toggleSidebar() {
	loadSidebarIfNeeded();
	setSidebarOpen(sidebar.style.display === "none");
}
function loadSidebarIfNeeded() {
	if (sidebar.src === "") sidebar.src = SIDEBAR_URL;
}
function setSidebarOpen(isOpen) {
	sidebar.style.display = isOpen ? "block" : "none";
	sidebarTab.style.right = isOpen ? SIDEBAR_WIDTH : "0";
	sidebarTab.textContent = isOpen ? "Close" : TAB_TITLE;
}
function handleSidebarMessage(event) {
	if (event.source !== sidebar.contentWindow) return;
	const message = event.data;
	if (message?.rowdySearch === "fullScreen") setSidebarFullScreen(message.isFullScreen);
	if (message?.rowdySearch === "close") setSidebarOpen(false);
}
function handleToolbarMessage(message, _sender, sendResponse) {
	if (message !== "toggleSidebar") return;
	toggleSidebar();
	sendResponse("done");
}
function setSidebarFullScreen(isFullScreen) {
	sidebar.style.width = isFullScreen ? "100vw" : SIDEBAR_WIDTH;
	sidebar.style.boxShadow = isFullScreen ? "none" : SIDEBAR_SHADOW;
	sidebar.style.background = isFullScreen ? "transparent" : SIDEBAR_BACKGROUND;
	sidebarTab.style.display = isFullScreen ? "none" : "block";
}
function createSidebar() {
	const iframe = document.createElement("iframe");
	iframe.allow = "clipboard-write; web-share";
	Object.assign(iframe.style, {
		display: "none",
		position: "fixed",
		top: "0",
		right: "0",
		width: SIDEBAR_WIDTH,
		height: "100vh",
		border: "none",
		background: SIDEBAR_BACKGROUND,
		boxShadow: SIDEBAR_SHADOW,
		zIndex: ON_TOP_OF_EVERYTHING
	});
	return iframe;
}
function createSidebarTab() {
	const button = document.createElement("button");
	button.textContent = TAB_TITLE;
	button.className = TAB_CLASS;
	Object.assign(button.style, {
		position: "fixed",
		top: "50%",
		right: "0",
		transform: "translateY(-50%)",
		writingMode: "vertical-rl",
		padding: "16px 8px",
		border: "none",
		borderRadius: "8px 0 0 8px",
		background: "#ea580c",
		color: "white",
		font: "600 14px system-ui, sans-serif",
		letterSpacing: "1px",
		cursor: "pointer",
		transition: "background-color 0.15s",
		zIndex: ON_TOP_OF_EVERYTHING
	});
	return button;
}
//#endregion
//#region src/content/searchColumn.ts
var COLUMN_TITLE = "RowdySearch";
var SITE_NAVY = "#0c2340";
function tablesWithColumns(neededTitles) {
	return [...document.querySelectorAll("table")].filter((table) => {
		const titles = columnTitles(table);
		return neededTitles.every((title) => titles.includes(title));
	});
}
function addSearchButtons(table, { readSection, takeOverColumn }) {
	if (takeOverColumn === void 0) addColumn(table, readSection);
	else fillColumn(table, takeOverColumn, readSection);
}
function addColumn(table, readSection) {
	const headerRow = table.tHead.rows[0];
	const siteTitles = columnTitles(table).filter((title) => title !== COLUMN_TITLE);
	const columnToCopyStyleFrom = siteTitles.findLastIndex((title) => title !== "");
	if (headerRow.cells.length === siteTitles.length) headerRow.append(cellLike(headerRow.cells[columnToCopyStyleFrom], COLUMN_TITLE));
	for (const body of table.tBodies) for (const row of body.rows) {
		const isCourseRowWithoutButton = row.cells.length === siteTitles.length;
		const isSpanningRow = row.cells.length < siteTitles.length;
		if (isCourseRowWithoutButton) {
			const cell = cellLike(row.cells[columnToCopyStyleFrom], "");
			cell.append(searchButtonForRow(row, siteTitles, readSection));
			row.append(cell);
		} else if (isSpanningRow) stretchAcrossTable(row, siteTitles.length + 1);
	}
}
function fillColumn(table, takenTitle, readSection) {
	const titles = columnTitles(table);
	const buttonColumn = titles.findIndex((title) => title === takenTitle || title === COLUMN_TITLE);
	if (buttonColumn === -1) return;
	retitle(table.tHead.rows[0].cells[buttonColumn], takenTitle, COLUMN_TITLE);
	for (const body of table.tBodies) for (const row of body.rows) {
		if (!(row.cells.length === titles.length)) continue;
		const cell = row.cells[buttonColumn];
		if (!(cell.querySelector(`.rowdysearch-search-button`) !== null)) cell.prepend(searchButtonForRow(row, titles, readSection));
	}
}
function columnTitles(table) {
	const headerRow = table.tHead?.rows[0];
	if (!headerRow) return [];
	return [...headerRow.cells].map((cell) => cell.textContent.trim());
}
function searchButtonForRow(row, titles, readSection) {
	const cellUnder = (columnTitle) => row.cells[titles.indexOf(columnTitle)];
	const button = styledSearchButton();
	button.addEventListener("click", async () => {
		try {
			showInSidebar(await readSection(cellUnder));
		} catch (error) {
			console.warn("RowdySearch: couldn't read this row.", error);
			openSidebar();
		}
	});
	return button;
}
function retitle(headerCell, from, to) {
	const textNodes = document.createTreeWalker(headerCell, NodeFilter.SHOW_TEXT);
	while (textNodes.nextNode()) {
		const textNode = textNodes.currentNode;
		if (textNode.textContent.trim() !== from) continue;
		textNode.textContent = to;
		if (textNode.parentElement?.title === from) textNode.parentElement.title = to;
	}
}
function stretchAcrossTable(row, columnCount) {
	let columnsCovered = 0;
	for (const cell of row.cells) columnsCovered += cell.colSpan;
	const lastCell = row.cells[row.cells.length - 1];
	if (lastCell && columnsCovered < columnCount) lastCell.colSpan += columnCount - columnsCovered;
}
function cellLike(template, text) {
	const cell = document.createElement(template.tagName.toLowerCase());
	cell.className = template.className;
	cell.textContent = text;
	return cell;
}
function styledSearchButton() {
	const button = document.createElement("button");
	button.type = "button";
	button.textContent = "Search";
	button.className = SEARCH_BUTTON_CLASS;
	Object.assign(button.style, {
		padding: "4px 12px",
		border: "none",
		borderRadius: "4px",
		background: SITE_NAVY,
		color: "white",
		font: "inherit",
		cursor: "pointer",
		transition: "background-color 0.15s"
	});
	return button;
}
//#endregion
//#region src/content/index.ts
var SEARCHABLE_TABLES = [
	{
		columns: SCHEDULE_PLANNER_COLUMNS,
		readSection: readSchedulePlannerSection
	},
	{
		columns: BANNER_SUMMARY_COLUMNS,
		readSection: readBannerSection
	},
	{
		columns: BANNER_RESULTS_COLUMNS,
		readSection: readBannerResultsSection,
		takeOverColumn: BANNER_RESULTS_BUTTON_COLUMN
	}
];
var brokenTables = /* @__PURE__ */ new WeakSet();
addPageStyles();
addSidebar();
addAllSearchButtons();
new MutationObserver(addAllSearchButtons).observe(document.body, {
	childList: true,
	subtree: true
});
function addAllSearchButtons() {
	for (const searchableTable of SEARCHABLE_TABLES) for (const table of tablesWithColumns(searchableTable.columns)) try {
		addSearchButtons(table, searchableTable);
	} catch (error) {
		if (!brokenTables.has(table)) console.warn("RowdySearch: couldn't add Search buttons to a table.", error);
		brokenTables.add(table);
	}
}
//#endregion
