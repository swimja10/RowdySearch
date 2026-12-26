"""Opens a browser with RowdySearch loaded, for looking at UTSA's real registration pages.

    .venv/bin/python tools/real_site_browser.py

Sign in to UTSA yourself in the window that opens. The sign-in is kept in a folder outside this
repository (~/.rowdysearch/utsa-browser), so it can never be committed. Close the window to stop.

While the window is open, a script can look at the same pages by connecting to it:

    playwright.chromium.connect_over_cdp("http://127.0.0.1:9222")
"""

from pathlib import Path

from playwright.sync_api import sync_playwright

EXTENSION = Path(__file__).resolve().parents[1]  # the folder with manifest.json and dist/
PROFILE = Path.home() / ".rowdysearch" / "utsa-browser"
START_PAGE = "https://ssbprod.utsa.edu/StudentRegistrationSsb/ssb/registration"
PORT = 9222  # only this computer can connect to it

PROFILE.mkdir(parents=True, exist_ok=True)
PROFILE.chmod(0o700)  # only you can read the sign-in

with sync_playwright() as playwright:
    browser = playwright.chromium.launch_persistent_context(
        PROFILE,
        headless=False,
        no_viewport=True,
        args=[
            f"--disable-extensions-except={EXTENSION}",
            f"--load-extension={EXTENSION}",
            f"--remote-debugging-port={PORT}",
        ],
    )
    browser.pages[0].goto(START_PAGE)
    browser.wait_for_event("close", timeout=0)
