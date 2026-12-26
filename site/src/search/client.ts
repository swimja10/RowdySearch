// prefetch downloads a page ahead of time, once, so opening it is instant.
import { prefetch } from "astro:prefetch";
import { onSearchState, searchFor, searchState, startSearch } from "./connection.ts";
import type { SearchResponse } from "./engine.ts";

// The search box, on every page. It draws results as you type and goes to the best one on Enter,
// the same way the extension's sidebar does. The searching itself happens in connection.ts.
// The markup is in components/SearchBox.astro: a form[data-search] holding the input and an empty
// [data-search-panel] for the results, with the slim index's address in data-search-index.
//
// For screen readers it follows the ARIA "combobox" pattern: the cursor stays in the input, and
// aria-activedescendant names the option the arrow keys are on.
// https://www.w3.org/WAI/ARIA/apg/patterns/combobox/

// How many milliseconds after the last keystroke the page Enter would open starts loading ahead
// of time.
const PREFETCH_AFTER = 120;

// Once the page has loaded, the browser is asked (requestIdleCallback) to get the search ready in
// its next quiet moment, or after this many milliseconds if no quiet moment comes.
const START_SEARCH_WITHIN = 2000;
// A browser with no way to ask for a quiet moment (some versions of Safari) just waits this many
// milliseconds.
const START_SEARCH_AFTER = 1200;

const OPTION_STYLE = "flex items-center justify-between gap-3 px-3 py-2 outline-none";
const ACTIVE_STYLE = "bg-zinc-700";
const LINK_STYLE = "text-orange-400 hover:text-orange-300 hover:underline";
const MESSAGE_STYLE = "px-3 py-3 text-sm text-zinc-400"; // "Loading search…" and "No matches"
const TWO_LINES_STYLE = "flex min-w-0 flex-col"; // an option's name with its detail underneath
const DETAIL_STYLE = "truncate text-xs text-zinc-400";

// Makes a <tag> with these classes and this text. The <Tag ...> part only tells TypeScript that
// element("a", ...) gives back a link, element("button", ...) a button, and so on.
function element<Tag extends keyof HTMLElementTagNameMap>(
  tag: Tag,
  style: string,
  text?: string,
): HTMLElementTagNameMap[Tag] {
  const made = document.createElement(tag);
  made.className = style;
  if (text !== undefined) made.textContent = text;
  return made;
}

function formatTime(milliseconds: number): string {
  return milliseconds < 1 ? "under 1 ms" : `${Math.round(milliseconds)} ms`;
}

function setUp(form: HTMLFormElement) {
  // "!" tells TypeScript it's never null: SearchBox.astro has all three.
  const input = form.querySelector("input")!;
  const panel = form.querySelector<HTMLElement>("[data-search-panel]")!;
  const indexUrl = form.dataset.searchIndex!;

  // The state of the box, shared by the functions below:
  //   shown           the answer on screen, or null while the panel shows "Loading", the failure,
  //                   or nothing. drawResults() sets it. drawStatus() and drawFailure() clear it.
  //   active          which option the arrow keys are on (0 is the first), or -1 for none.
  //                   Every draw() and close() puts it back to -1.
  //   enterIsWaiting  Enter was pressed before the answer arrived, so ask() opens the page as soon
  //                   as it does. Only typing clears it: closing the panel doesn't.
  let shown: SearchResponse | null = null;
  let active = -1;
  let enterIsWaiting = false;
  // The type means "whatever setTimeout gives back".
  let prefetchTimer: ReturnType<typeof setTimeout> | undefined;

  const typed = () => input.value.trim();
  const options = () => [...panel.querySelectorAll<HTMLAnchorElement>("[data-option]")];

  function open() {
    panel.hidden = false;
    input.setAttribute("aria-expanded", "true");
  }

  function close() {
    panel.hidden = true;
    input.setAttribute("aria-expanded", "false");
    input.removeAttribute("aria-activedescendant");
    active = -1;
  }

  function draw(...parts: HTMLElement[]) {
    panel.replaceChildren(...parts);
    active = -1;
    input.removeAttribute("aria-activedescendant");
  }

  function drawStatus(text: string) {
    shown = null;
    draw(element("p", MESSAGE_STYLE, text));
  }

  function drawFailure() {
    shown = null;
    const message = element("div", "flex flex-col gap-2 px-3 py-3 text-sm");
    message.append(
      element("p", "text-zinc-300", "Search couldn't load. Check your connection and try again."),
    );

    const retry = element(
      "button",
      "self-start rounded bg-orange-600 px-2 py-1 text-zinc-100 hover:bg-orange-500",
      "Try again",
    );
    retry.type = "button";
    retry.addEventListener("click", () => {
      startSearch(indexUrl);
      input.focus();
    });

    const browse = element("p", "text-zinc-400", "Or browse ");
    const subjects = element("a", LINK_STYLE, "every subject");
    subjects.href = "/subjects/";
    const professors = element("a", LINK_STYLE, "every professor");
    professors.href = "/professors/";
    browse.append(subjects, " and ", professors, ".");

    message.append(retry, browse);
    draw(message);
  }

  function option(url: string, number: number): HTMLAnchorElement {
    const link = element("a", OPTION_STYLE);
    link.href = url;
    link.id = `${input.id}-option-${number}`;
    link.setAttribute("role", "option");
    link.dataset.option = ""; // adds a data-option attribute, which is how options() finds the rows
    // Start loading a result's page as soon as it's pointed at, so the click feels instant.
    for (const hint of ["pointerenter", "touchstart", "focus"]) {
      // passive: this listener never cancels the event, so the browser doesn't wait on it to
      // scroll.
      link.addEventListener(hint, () => prefetch(url), { passive: true });
    }
    return link;
  }

  function drawResults(response: SearchResponse) {
    shown = response;
    if (response.target === null) {
      draw(element("p", MESSAGE_STYLE, `No matches for "${response.query}".`));
      return;
    }

    const list = element("div", "flex flex-col");
    list.setAttribute("role", "listbox");
    list.setAttribute("aria-label", "Search results");

    const enterUrl = response.target.url;
    const enterRow = option(enterUrl, 0);
    const enterText = element("span", TWO_LINES_STYLE);
    enterText.append(
      element("span", "truncate font-semibold text-orange-400", response.target.label),
      element("span", DETAIL_STYLE, response.target.detail),
    );
    const enterKey = element(
      "span",
      "shrink-0 rounded border border-zinc-600 px-1.5 py-0.5 text-xs text-zinc-400",
      "Enter",
    );
    enterRow.append(enterText, enterKey);
    list.append(enterRow);

    // Under it, each professor's class that matched. The one Enter already goes to isn't listed
    // twice.
    const others = response.results.filter((result) => result.url !== enterUrl);
    others.forEach((result, number) => {
      const row = option(result.url, number + 1);
      row.classList.add("border-t", "border-zinc-700");
      const text = element("span", TWO_LINES_STYLE);
      text.append(
        element("span", "truncate font-medium", result.professor),
        element("span", DETAIL_STYLE, `${result.code} · ${result.title}`),
      );
      row.append(text, element("span", "shrink-0 text-xs text-zinc-500", result.lastTaught));
      list.append(row);
    });

    const matchWord = response.total === 1 ? "match" : "matches";
    const matches = `${response.total.toLocaleString("en-US")} ${matchWord}`;
    let best = "";
    if (response.total > response.results.length) {
      best = `, showing the best ${response.results.length}`;
    }
    const footer = element(
      "p",
      "border-t border-zinc-700 px-3 py-1.5 text-xs text-zinc-500",
      `${matches}${best} · ${formatTime(response.milliseconds)}`,
    );

    draw(list, footer);
  }

  function go(url: string) {
    window.location.href = url;
  }

  // Asks for the results for what's typed, and draws them unless more has been typed since.
  function ask() {
    const query = typed();
    if (query === "") return;
    if (searchState() === "failed") {
      drawFailure();
      return;
    }
    if (searchState() !== "ready") {
      // `shown` is only set here if the background thread crashed while the panel was closed (when
      // it's open, the listener below draws "Loading"). Those old results stay up until it's ready.
      if (shown === null) drawStatus("Loading search…");
      return;
    }

    searchFor(query).then((response) => {
      const hasTypedMoreSince = typed() !== query;
      if (hasTypedMoreSince) return;
      drawResults(response);
      if (response.target === null) return;

      if (enterIsWaiting) go(response.target.url);
      else prefetchSoon(query, response.target.url);
    });
  }

  function prefetchSoon(query: string, url: string) {
    clearTimeout(prefetchTimer);
    prefetchTimer = setTimeout(() => {
      if (typed() === query) prefetch(url);
    }, PREFETCH_AFTER);
  }

  function typedSomething() {
    enterIsWaiting = false;
    startSearch(indexUrl);
    if (typed() === "") {
      shown = null;
      close();
      return;
    }
    open();
    ask();
  }

  // Puts the highlight on option number `next`. Past either end it wraps around: Down from the last
  // row lands on the first, and Up from the first lands on the last.
  function moveTo(next: number) {
    const all = options();
    if (all.length === 0) return;
    all[active]?.classList.remove(ACTIVE_STYLE);
    all[active]?.removeAttribute("aria-selected");

    active = (next + all.length) % all.length;
    const link = all[active];
    link.classList.add(ACTIVE_STYLE);
    link.setAttribute("aria-selected", "true");
    link.scrollIntoView({ block: "nearest" });
    input.setAttribute("aria-activedescendant", link.id);
    prefetch(link.href);
  }

  function pressedEnter() {
    if (typed() === "") return;

    const picked = options()[active];
    if (picked !== undefined) {
      go(picked.href);
      return;
    }

    // The answer for what's typed isn't here yet: go as soon as it arrives (see ask()).
    if (shown === null || shown.query !== typed()) {
      enterIsWaiting = true;
      open();
      ask();
      return;
    }

    // The answer on screen is for what's typed. When nothing matched, Enter does nothing.
    if (shown.target !== null) go(shown.target.url);
  }

  input.addEventListener("input", typedSomething);
  input.addEventListener("focus", () => {
    startSearch(indexUrl);
    if (typed() !== "") {
      open();
      ask();
    }
  });

  input.addEventListener("keydown", (event) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      if (panel.hidden) return;
      event.preventDefault();
      // Before anything is highlighted, `active` is -1. Up then starts from the last row.
      if (event.key === "ArrowDown") moveTo(active + 1);
      else moveTo(Math.max(active, 0) - 1);
    } else if (event.key === "Escape") {
      if (!panel.hidden) event.preventDefault();
      close();
    } else if (event.key === "Enter") {
      event.preventDefault();
      pressedEnter();
    }
  });

  // The search finished loading, or failed, while the box was in use: catch up. Asking again once
  // it's ready is also what sends a waiting Enter (enterIsWaiting) on its way.
  onSearchState((state) => {
    if (panel.hidden || typed() === "") return;
    if (state === "failed") drawFailure();
    else if (state === "loading") drawStatus("Loading search…");
    else ask();
  });

  // Tabbing out of the form closes the results. relatedTarget is where the cursor went: null when
  // a result is tapped in Safari, so null closes nothing. A click outside is caught by pointerdown
  // below.
  form.addEventListener("focusout", (event) => {
    const goesTo = event.relatedTarget as Node | null;
    if (goesTo !== null && !form.contains(goesTo)) close();
  });
  document.addEventListener("pointerdown", (event) => {
    if (!form.contains(event.target as Node)) close();
  });

  // The home page's box is ready to type in on a computer. On a phone that would pop the keyboard
  // up.
  if (form.dataset.searchAutofocus !== undefined) {
    const hasMouse = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (hasMouse) input.focus({ preventScroll: true });
  }
}

const forms = [...document.querySelectorAll<HTMLFormElement>("form[data-search]")];
forms.forEach(setUp);

if (forms.length > 0) {
  const indexUrl = forms[0].dataset.searchIndex!;

  // Get the search ready once the page itself has finished loading, so it's there before the first
  // keystroke. Someone saving data only gets it when they touch the search box.
  // navigator.connection isn't in every browser or in TypeScript's types, so its shape is written
  // out here.
  const connection = (navigator as { connection?: { saveData?: boolean } }).connection;
  const savesData = connection?.saveData === true;
  if (!savesData) {
    const startWhenIdle = () => {
      if ("requestIdleCallback" in window) {
        requestIdleCallback(() => startSearch(indexUrl), { timeout: START_SEARCH_WITHIN });
      } else {
        setTimeout(() => startSearch(indexUrl), START_SEARCH_AFTER);
      }
    };
    if (document.readyState === "complete") startWhenIdle();
    else window.addEventListener("load", startWhenIdle, { once: true });
  }

  // "/" jumps to the search box.
  document.addEventListener("keydown", (event) => {
    const typingAlready =
      event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement;
    const hasModifier = event.ctrlKey || event.metaKey || event.altKey;
    if (event.key !== "/" || typingAlready || hasModifier) return;
    event.preventDefault();
    forms[0].querySelector("input")!.focus();
  });
}
