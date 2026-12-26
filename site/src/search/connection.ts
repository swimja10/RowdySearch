import type { SearchResponse } from "./engine.ts";
import type { FromWorker, ToWorker } from "./messages.ts";

// The page's line to the search engine. It hides where the engine runs (a background thread, or
// the page itself when that can't start) and handles a slim index that fails to load. Its states:
//
//   idle -> loading -> ready -> the background thread breaks -> loading again, on the page
//              |
//              +-- a try fails -> wait 1 s, try again -> wait 3 s, try again -> failed
//
// From "failed", startSearch() (the Try again button) starts over at "loading".
// A try has a background thread load the engine, starting one if there isn't one. If the thread
// can't start or breaks, that same try loads the engine on the page instead, and the next try
// starts with a new thread again.

type SearchState = "idle" | "loading" | "ready" | "failed";

// A failed load tries again by itself twice, after 1 and then 3 seconds, before saying so.
const RETRY_DELAYS = [1000, 3000];
// It normally takes well under a second. One that hangs this long is given up on and tried again.
const GIVE_UP_AFTER = 15_000;

type Listener = (state: SearchState) => void;

let state: SearchState = "idle";
let indexUrl = "";
let retriesUsed = 0; // since startSearch()
// The type means "whatever setTimeout gives back".
let giveUpTimer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<Listener>();

// How a search reaches the engine once it's ready: askWorker, or straight to it when it runs on
// the page.
let askEngine: ((query: string) => Promise<SearchResponse>) | undefined;
let worker: Worker | undefined; // the background thread, running worker.ts
let nextId = 1;
// The searches the background thread hasn't answered yet, by id (see askWorker).
const unanswered = new Map<number, (response: SearchResponse) => void>();

export function searchState(): SearchState {
  return state;
}

// Calls `listener` every time the search becomes ready, starts loading, or fails.
export function onSearchState(listener: Listener): void {
  listeners.add(listener);
}

function setState(next: SearchState) {
  state = next;
  for (const listener of listeners) listener(next);
}

// Starts getting the search ready, if it isn't ready or on its way already. Safe to call often:
// the search box calls it when it's touched, and the page calls it once it has finished loading.
export function startSearch(url: string): void {
  if (state === "loading" || state === "ready") return;
  indexUrl = url;
  retriesUsed = 0;
  setState("loading");
  load();
}

// The search's answer for `query`. Only call it once the state is "ready": askEngine is set by
// then.
export function searchFor(query: string): Promise<SearchResponse> {
  return askEngine!(query);
}

// One try at getting the engine ready.
function load() {
  startGiveUpTimer();

  if (worker === undefined) {
    try {
      // Starts worker.ts in a background thread (a "web worker"), or throws in a browser that
      // can't. The URL means "worker.ts, next to this file": the build tool turns it into the built
      // file's address. type: "module" lets worker.ts use import.
      worker = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });
      // "error" is the thread itself breaking. A download that failed arrives as a "failed"
      // message.
      worker.addEventListener("message", (event: MessageEvent<FromWorker>) => hear(event.data));
      worker.addEventListener("error", workerBroke);
    } catch {
      searchOnThePage();
      return;
    }
  }

  // `satisfies ToWorker` has TypeScript check that this is a message the thread knows.
  worker.postMessage({ type: "load", indexUrl } satisfies ToWorker);
}

function startGiveUpTimer() {
  clearTimeout(giveUpTimer);
  giveUpTimer = setTimeout(() => {
    if (state !== "loading") return;
    worker?.terminate();
    worker = undefined;
    retryOrGiveUp(`no answer after ${GIVE_UP_AFTER / 1000} seconds`);
  }, GIVE_UP_AFTER);
}

// The thread's own code failed to load, or crashed (maybe after "ready"), so search on the page
// instead. After "ready" no give-up timer is running, so a page load that hangs then is never
// given up on.
function workerBroke(event: ErrorEvent) {
  event.preventDefault(); // or the browser also reports it as an error nobody handled
  askEngine = undefined;
  // Searches it never answered are dropped, so their promises never finish. That's fine: the
  // search box asks again once the search is ready (its onSearchState listener in client.ts).
  unanswered.clear();
  if (state !== "loading") setState("loading");
  searchOnThePage();
}

function hear(message: FromWorker) {
  if (message.type === "ready") {
    clearTimeout(giveUpTimer);
    askEngine = askWorker;
    setState("ready");
    return;
  }
  if (message.type === "failed") {
    retryOrGiveUp(message.reason);
    return;
  }

  // "results": the answer to the search with this id. Finish that search's promise.
  const finish = unanswered.get(message.id);
  if (finish !== undefined) finish(message.response);
  unanswered.delete(message.id);
}

// Sends a search to the background thread and promises its answer. For example: this keeps
// 7 -> resolve in `unanswered` and posts { id: 7, query }. Later the thread posts back
// { id: 7, response }, and hear() looks up 7 and calls resolve(response).
function askWorker(query: string): Promise<SearchResponse> {
  return new Promise((resolve) => {
    const id = nextId;
    nextId += 1;
    unanswered.set(id, resolve);
    worker!.postMessage({ type: "search", id, query } satisfies ToWorker);
  });
}

// Without a background thread, the engine runs on the page. It's the same engine and the same
// index, so the answers are the same. Typing may stutter on a slow phone.
async function searchOnThePage() {
  worker?.terminate();
  worker = undefined;
  try {
    // import() here, not at the top: the page only downloads the engine's code when it's needed,
    // which is rare.
    const { loadEngine } = await import("./loadEngine.ts");
    const engine = await loadEngine(indexUrl);
    clearTimeout(giveUpTimer);
    askEngine = (query) => Promise.resolve(engine.search(query));
    setState("ready");
  } catch (error) {
    retryOrGiveUp(String(error));
  }
}

function retryOrGiveUp(reason: string) {
  clearTimeout(giveUpTimer);
  if (retriesUsed < RETRY_DELAYS.length) {
    console.warn(
      `RowdySearch: the search couldn't load, trying again (${retriesUsed + 1} of ${RETRY_DELAYS.length}).`,
      reason,
    );
    const delay = RETRY_DELAYS[retriesUsed];
    retriesUsed += 1;
    setTimeout(load, delay);
    return;
  }
  console.error("RowdySearch: the search couldn't load.", reason);
  setState("failed");
}
