// The RowdySearch sidebar on top of a web page, and the "RowdySearch" tab that opens it.
// The sidebar lives in an iframe so the site's CSS can't break our Tailwind styles, and ours can't
// break the site. Tailwind classes don't exist on these pages, so the tab is styled by hand here.
import type { CourseSection, SidebarMessage, ToolbarMessage } from "../page.ts";
import { TAB_CLASS } from "./pageStyles.ts";

// The address of the sidebar's React app inside the extension
// (chrome-extension://.../dist/index.html). "web_accessible_resources" in manifest.json is what
// lets a web page load it.
const SIDEBAR_URL = chrome.runtime.getURL("dist/index.html");
const SIDEBAR_WIDTH = "420px"; // only set here: the app inside measures its own width
const SIDEBAR_SHADOW = "-4px 0 16px rgba(0, 0, 0, 0.4)";
// The sidebar's own dark background (Tailwind's zinc-900), on the iframe too, so the page never
// shows through it, even before the sidebar has loaded.
const SIDEBAR_BACKGROUND = "#18181b";
const ON_TOP_OF_EVERYTHING = "2147483647"; // the highest z-index a browser allows
const TAB_TITLE = "RowdySearch";

// Made as soon as this file is imported. addSidebar() puts them on the page.
const sidebar = createSidebar();
const sidebarTab = createSidebarTab();

export function addSidebar() {
  sidebarTab.addEventListener("click", toggleSidebar);
  // Our iframe posts window messages. background.ts isn't on the page, so it uses Chrome's own
  // messages.
  window.addEventListener("message", handleSidebarMessage);
  chrome.runtime.onMessage.addListener(handleToolbarMessage);
  document.body.append(sidebar, sidebarTab);
}

// Opens the sidebar on whatever it was showing (its home page the first time).
export function openSidebar() {
  loadSidebarIfNeeded();
  setSidebarOpen(true);
}

// Opens the sidebar straight to one section's professor and class.
export function showInSidebar(section: CourseSection) {
  // The sidebar reads the section from the part of its address after "#"
  // (context/LookupProvider.tsx), which works whether or not it has loaded yet. Changing only that
  // part doesn't load it again.
  sidebar.src = `${SIDEBAR_URL}#${encodeURIComponent(JSON.stringify(section))}`;
  setSidebarOpen(true);
}

function toggleSidebar() {
  loadSidebarIfNeeded();
  setSidebarOpen(sidebar.style.display === "none");
}

// The sidebar loads every professor's data, so it isn't loaded until it's first opened.
function loadSidebarIfNeeded() {
  if (sidebar.src === "") sidebar.src = SIDEBAR_URL;
}

function setSidebarOpen(isOpen: boolean) {
  sidebar.style.display = isOpen ? "block" : "none";
  sidebarTab.style.right = isOpen ? SIDEBAR_WIDTH : "0";
  sidebarTab.textContent = isOpen ? "Close" : TAB_TITLE;
}

// The sidebar (utils/hostPage.ts) asks for the whole screen for Analytical Mode, to shrink back,
// or to close.
function handleSidebarMessage(event: MessageEvent<SidebarMessage>) {
  // Any script or iframe on the page can post to this window. Only our iframe's window
  // (contentWindow) counts.
  if (event.source !== sidebar.contentWindow) return;

  // "?." because other code inside our iframe (a library) could post anything, even nothing.
  const message = event.data;
  if (message?.rowdySearch === "fullScreen") setSidebarFullScreen(message.isFullScreen);
  if (message?.rowdySearch === "close") setSidebarOpen(false);
}

// Clicking RowdySearch's icon in Chrome's toolbar opens or closes the sidebar (see background.ts).
// Chrome always passes these three things. We have no use for the sender.
function handleToolbarMessage(
  message: ToolbarMessage,
  _sender: unknown,
  sendResponse: (reply: string) => void,
) {
  if (message !== "toggleSidebar") return;

  toggleSidebar();
  // background.ts is waiting for an answer. The answer's text isn't used.
  sendResponse("done");
}

// The iframe jumps to the full width of the screen at once. Inside it, Analytical Mode then grows
// its own panel from the sidebar's width to the whole screen (see slideIn in AnalyticsMode.tsx).
function setSidebarFullScreen(isFullScreen: boolean) {
  sidebar.style.width = isFullScreen ? "100vw" : SIDEBAR_WIDTH;
  // While it covers the screen the iframe is see-through, so the page shows around the panel as it
  // grows.
  sidebar.style.boxShadow = isFullScreen ? "none" : SIDEBAR_SHADOW;
  sidebar.style.background = isFullScreen ? "transparent" : SIDEBAR_BACKGROUND;
  sidebarTab.style.display = isFullScreen ? "none" : "block";
}

function createSidebar() {
  const iframe = document.createElement("iframe");
  // Lets the home page's Share buttons copy the link and open the system's share menu.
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
    zIndex: ON_TOP_OF_EVERYTHING,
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
    background: "#ea580c", // Tailwind's orange-600, same as the sidebar's buttons
    color: "white",
    font: "600 14px system-ui, sans-serif",
    letterSpacing: "1px",
    cursor: "pointer",
    transition: "background-color 0.15s",
    zIndex: ON_TOP_OF_EVERYTHING,
  });
  return button;
}
