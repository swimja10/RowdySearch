import type { APIRoute } from "astro";
import { compareFiles } from "../../compare/compareFiles.ts";

// Writes the data Analytical Mode downloads, as /compare-data/<number>.<fingerprint>.json. The
// data is cut into numbered files by subject (see compare/compareFiles.ts), so a comparison
// downloads only the files it needs. The fingerprint is a short code that changes whenever a
// file's data does.
//
// How Astro makes files from a file with [brackets] in its name, all of it during the build:
// getStaticPaths() lists the files to make. Each one's params fill in the brackets ([file] here,
// with a name like "07.3f9a1c0b7e") and its props are handed to GET. GET runs once for each, and
// the Response it returns (the file's text and its type) is saved as the file.
export function getStaticPaths() {
  return compareFiles().files.map((file) => ({
    params: { file: file.name },
    props: { json: file.json },
  }));
}

export const GET: APIRoute = ({ props }) =>
  new Response(props.json, { headers: { "Content-Type": "application/json; charset=utf-8" } });
