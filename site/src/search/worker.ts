import type { Engine } from "./engine.ts";
import { loadEngine } from "./loadEngine.ts";
import type { FromWorker, ToWorker } from "./messages.ts";

// The search's background thread. Searching here means typing never stutters, even on a slow
// phone: the page only draws results, and this does the looking.
//
// This file runs as a web worker. In here postMessage() sends to the page, and a "message" event
// is the page talking to us. The page's end of the line is connection.ts.

const say = (message: FromWorker) => postMessage(message);
let engine: Engine | undefined;

addEventListener("message", async (event: MessageEvent<ToWorker>) => {
  const message = event.data;

  if (message.type === "load") {
    try {
      engine = await loadEngine(message.indexUrl);
      say({ type: "ready" });
    } catch (error) {
      say({ type: "failed", reason: String(error) });
    }
    return;
  }

  // Anything else is a search. Its id goes back with the answer, so the page knows which search
  // it's for. The page only searches after "ready", so the engine is there: the check is for
  // TypeScript.
  if (engine !== undefined) {
    say({ type: "results", id: message.id, response: engine.search(message.query) });
  }
});
