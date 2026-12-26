import { createHash } from "node:crypto";
import { professorSlug } from "../data/addresses.ts";
import { loadData } from "../data/professors.ts";
import { buildSlimIndex } from "./slimIndex.ts";

// The slim index as the file the browser downloads. Its name has a fingerprint of its contents in
// it, so browsers can keep it forever: when the data changes, the name changes with it.
//
// This runs only while the site is being built (in Node), never in the browser.
// components/SearchBox.astro puts the file's address in the search form, and
// pages/search-index.[fingerprint].json.ts writes the file: an Astro page whose output is the JSON
// file, with the fingerprint from here in place of [fingerprint].
type IndexFile = {
  json: string;
  fingerprint: string; // "3f9a1c0b7e"
  url: string; // "/search-index.3f9a1c0b7e.json"
};

// The start of the contents' SHA-256 hash. This many characters is plenty to tell two versions
// apart.
const FINGERPRINT_LENGTH = 10;

// Made once and kept: every one of the site's pages has a search box that asks for it.
let built: IndexFile | undefined;

export function searchIndexFile(): IndexFile {
  if (built === undefined) {
    const json = JSON.stringify(buildSlimIndex(loadData().professors, professorSlug));
    const hash = createHash("sha256").update(json).digest("hex");
    const fingerprint = hash.slice(0, FINGERPRINT_LENGTH);
    built = { json, fingerprint, url: `/search-index.${fingerprint}.json` };
  }
  return built;
}
