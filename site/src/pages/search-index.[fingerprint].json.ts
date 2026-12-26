import type { APIRoute } from "astro";
import { searchIndexFile } from "../search/indexFile.ts";

// Writes the file the search box downloads, as /search-index.<fingerprint>.json. It is the slim
// index: only what the search reads, a small part of the full data (see search/slimIndex.ts).
// The fingerprint is a short code made from the file's contents. New data gets a new name, so
// browsers can keep the file for good. searchIndexFile() builds it once and remembers it.
//
// How Astro makes a file from [brackets], getStaticPaths() and GET:
// see compare-data/[file].json.ts.
export function getStaticPaths() {
  return [{ params: { fingerprint: searchIndexFile().fingerprint } }];
}

export const GET: APIRoute = () =>
  new Response(searchIndexFile().json, {
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
