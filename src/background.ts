// Runs in the background for the whole extension (see "background" in manifest.json).
// Chrome starts it when something it listens for happens and may stop it afterwards,
// so it remembers nothing between clicks.
import type { ToolbarMessage } from "./page.ts";

const TOGGLE_SIDEBAR: ToolbarMessage = "toggleSidebar";

// Clicking RowdySearch's icon in Chrome's toolbar opens or closes the sidebar on that tab's page.
chrome.action.onClicked.addListener((tab) => {
  if (tab.id !== undefined) toggleSidebarIn(tab.id); // a tab's id is optional in Chrome's types
});

async function toggleSidebarIn(tabId: number) {
  try {
    // The registration sites already run the sidebar's script (dist/content.js, which is
    // content/index.ts after the build). Ask it: handleToolbarMessage in content/sidebar.ts
    // listens.
    await chrome.tabs.sendMessage(tabId, TOGGLE_SIDEBAR);
  } catch {
    // sendMessage fails when no script on the page is listening: this page doesn't have ours yet.
    // Add it and ask again. ("scripting" and "activeTab" in manifest.json allow that, but only
    // on the tab whose icon was clicked.)
    try {
      await chrome.scripting.executeScript({ target: { tabId }, files: ["dist/content.js"] });
      await chrome.tabs.sendMessage(tabId, TOGGLE_SIDEBAR);
    } catch (error) {
      // Chrome's own chrome:// pages never allow it, and there's nothing to do about that.
      console.info("RowdySearch can't open on this page.", error);
    }
  }
}
