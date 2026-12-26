import type { SearchResponse } from "./engine.ts";

// What the page and the search's background thread say to each other.
// Each message is one of the shapes listed. Checking `message.type` tells TypeScript which one.

export type ToWorker =
  | { type: "load"; indexUrl: string } // fetch the slim index and get ready
  | { type: "search"; id: number; query: string }; // the answer comes back with the same id

export type FromWorker =
  | { type: "ready" } // the index is downloaded and the engine is built
  | { type: "failed"; reason: string } // the index couldn't be loaded or read
  // the answer to the search with this id
  | { type: "results"; id: number; response: SearchResponse };
