// Gives every professor a permanent address, and remembers it in slugs.json.
//
// It runs before every build. A professor already in slugs.json keeps their address forever, so a
// link someone saved or a page Google indexed never breaks. Only new professors get new ones, and
// one who leaves the data keeps their line, so their address is never given to someone else.
//
// slugs.json is kept in git. When this adds addresses, commit the file: without it, another
// computer would make them again, and could hand them out differently.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";

const siteFolder = path.resolve(import.meta.dirname, "..");
const dataFile = path.resolve(siteFolder, "../data/professors.json");
const slugsFile = path.resolve(siteFolder, "slugs.json");

// "Bülent Temel" -> "bulent-temel". Keep this the same as defaultSlug() in src/search/urls.ts,
// which the search in the browser uses. (If they ever differ, the search's index just gets bigger.)
function slugOf(name) {
  return name
    .normalize("NFKD") // splits "ü" into "u" and a separate accent mark
    .replace(/[\u0300-\u036f]/g, "") // removes the accent marks
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const names = Object.keys(JSON.parse(readFileSync(dataFile, "utf8")));
const slugs = existsSync(slugsFile) ? JSON.parse(readFileSync(slugsFile, "utf8")) : {};
const taken = new Set(Object.values(slugs));

let added = 0;
for (const name of names) {
  if (slugs[name] !== undefined) continue;

  const base = slugOf(name);
  if (base === "") throw new Error(`"${name}" has no letters or numbers to make an address from.`);

  // Two names can make the same address, like "Bülent Temel" and "Bulent Temel". The one that
  // was here first keeps it. The next gets "-2", the one after that "-3".
  let slug = base;
  let number = 2;
  while (taken.has(slug)) {
    slug = `${base}-${number}`;
    number++;
  }

  slugs[name] = slug;
  taken.add(slug);
  added++;
}

if (added > 0) {
  // In order of name, so a new professor shows up in git as one added line.
  const byName = Object.entries(slugs).sort(([first], [second]) => first.localeCompare(second));
  writeFileSync(slugsFile, `${JSON.stringify(Object.fromEntries(byName), null, 2)}\n`);
}
console.log(`slugs.json: ${Object.keys(slugs).length} addresses, ${added} new.`);
