import type { SidebarMessage } from "../page.ts";

// The sidebar is an iframe sitting on top of a web page (content/sidebar.ts made it), and these ask
// that web page, which is window.parent, to change the iframe. Opened on its own (like with npm run
// dev), the sidebar has no web page around it: window.parent is then the window itself, and these
// do nothing.
const isOnAWebPage = window.parent !== window;

// How long to wait for the web page to resize the sidebar before carrying on without it.
const GIVE_UP_AFTER_MS = 500;

// Asks the web page to stretch the sidebar across the whole screen for Analytical Mode, or to
// shrink it back (setSidebarFullScreen in content/sidebar.ts). The Promise is done once the web
// page has resized the sidebar: Analytical Mode waits for that before growing its panel.
export function askPageForFullScreen(isFullScreen: boolean): Promise<void> {
  // Adds the class when true, removes it when false. It makes the sidebar's background see-through
  // (see index.html in the project folder), so the web page shows around the growing panel.
  document.body.classList.toggle("see-through", isFullScreen);
  if (!isOnAWebPage) return Promise.resolve();

  return new Promise((resolve) => {
    // Calling resolve marks the Promise as done (a second call does nothing). The iframe changing
    // size is the sign that the web page did it, so nothing has to be sent back. The timer is so
    // we don't wait forever if that never happens.
    window.addEventListener("resize", () => resolve(), { once: true });
    setTimeout(resolve, GIVE_UP_AFTER_MS);
    tellWebPage({ rowdySearch: "fullScreen", isFullScreen });
  });
}

// The web page only hides the sidebar, so its pages and data are still there when it's opened
// again.
export function closeSidebar() {
  if (isOnAWebPage) tellWebPage({ rowdySearch: "close" });
}

// postMessage is how an iframe talks to the page around it (handleSidebarMessage in
// content/sidebar.ts listens). "*" lets that page be any site, which is fine: the messages hold
// nothing private.
function tellWebPage(message: SidebarMessage) {
  window.parent.postMessage(message, "*");
}
