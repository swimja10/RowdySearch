import { useEffect, useState } from "react";
import { buildSearchIndex, type SearchIndex } from "../searcher.ts";
import { readProfessors, type Professor } from "../utils/gradeData.ts";

// The sidebar page is dist/index.html, so this points at data/ in the project folder.
// Reading it from there means the 10 MB file isn't copied into dist/ as well.
const PROFESSORS_URL = "../data/professors.json";

// What the student sees while the data loads (it normally takes about a second):
//   at 0 s   "Loading professors..."
//   at 8 s   the loading screen also offers Try again (SLOW_AFTER_MS)
// A try that fails, or hangs for 20 s (GIVE_UP_AFTER_MS), is tried again without asking: after 1 s,
// then after 3 s (RETRY_DELAYS_MS). When the third try fails too, the "couldn't load" screen shows.
// At the very worst that is 20 + 1 + 20 + 3 + 20 = 64 s after the start.
const SLOW_AFTER_MS = 8_000;
const GIVE_UP_AFTER_MS = 20_000;
const RETRY_DELAYS_MS = [1000, 3000];

export type GradeData = {
  professors: Record<string, Professor>;
  searchIndex: SearchIndex;
};

type GradeDataState =
  | { status: "loading"; isSlow: boolean }
  // triedByHand: Try again was clicked and it failed again
  | { status: "failed"; triedByHand: boolean }
  | { status: "ready"; gradeData: GradeData };

// Loads data/professors.json, trying again by itself when that fails.
// `tryAgain` starts the whole load over, for the Try again buttons.
export function useGradeData() {
  const [state, setState] = useState<GradeDataState>({ status: "loading", isSlow: false });
  // How many times Try again was clicked. The effect below runs again each time this changes,
  // which is what starts the load over.
  const [tryAgainClicks, setTryAgainClicks] = useState(0);

  useEffect(() => {
    // An AbortController is a stop button: stop.abort() cancels whatever was given stop.signal.
    const stop = new AbortController();
    // Cleared below as soon as the load ends, so it can't replace a "ready" or "failed" state.
    const slowTimer = setTimeout(
      () => setState({ status: "loading", isSlow: true }),
      SLOW_AFTER_MS,
    );

    loadWithRetries(stop.signal)
      .then((gradeData) => setState({ status: "ready", gradeData }))
      .catch((error) => {
        // We stopped this load ourselves (Try again started a new one), so it isn't a real failure.
        if (stop.signal.aborted) return;
        console.error("RowdySearch: couldn't load the professors.", error);
        setState({ status: "failed", triedByHand: tryAgainClicks > 0 });
      })
      .finally(() => clearTimeout(slowTimer));

    // React runs this before it runs the effect again, so the old load is stopped first.
    return () => {
      stop.abort();
      clearTimeout(slowTimer);
    };
  }, [tryAgainClicks]);

  function tryAgain() {
    setState({ status: "loading", isSlow: false });
    setTryAgainClicks((count) => count + 1);
  }

  return { state, tryAgain };
}

// Up to three tries. The loop makes the first two, waiting after each one that fails.
async function loadWithRetries(signal: AbortSignal): Promise<GradeData> {
  for (let retriesSoFar = 0; retriesSoFar < RETRY_DELAYS_MS.length; retriesSoFar++) {
    try {
      return await loadGradeData(signal);
    } catch (error) {
      if (signal.aborted) throw error; // stopped on purpose: don't try again
      const tryNumber = `${retriesSoFar + 1} of ${RETRY_DELAYS_MS.length}`;
      console.warn(
        `RowdySearch: loading the professors failed, trying again (${tryNumber}).`,
        error,
      );
      await wait(RETRY_DELAYS_MS[retriesSoFar], signal);
    }
  }
  // The third and last try. If it fails too, the error goes to whoever called this.
  return await loadGradeData(signal);
}

async function loadGradeData(signal: AbortSignal): Promise<GradeData> {
  // The download is cancelled when either thing happens: the load was stopped, or it took too long.
  const tookTooLong = AbortSignal.timeout(GIVE_UP_AFTER_MS);
  const stoppedOrTookTooLong = AbortSignal.any([signal, tookTooLong]);

  const response = await fetch(PROFESSORS_URL, { signal: stoppedOrTookTooLong });
  if (!response.ok) throw new Error(`${PROFESSORS_URL} answered ${response.status}`);

  const professors = readProfessors(await response.json());
  if (Object.keys(professors).length === 0) {
    throw new Error(`${PROFESSORS_URL} has no professors in it`);
  }
  return { professors, searchIndex: buildSearchIndex(professors) };
}

// Waits, but stops waiting (and throws) as soon as the load is stopped.
function wait(milliseconds: number, signal: AbortSignal): Promise<void> {
  // resolve ends the wait normally. reject ends it with an error: signal.reason, the one abort()
  // made.
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, milliseconds);
    signal.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);
        reject(signal.reason);
      },
      { once: true },
    );
  });
}
