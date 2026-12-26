// Runs after every build, and fails it when the site has grown past Cloudflare's free limit, when a
// link points at a page that isn't there, when words are glued to a link, when a page would be kept
// by browsers instead of fetched fresh, or when a page is missing something search engines read.
//
// Each check below is one function, which adds what it finds to the lists near the top. report()
// prints them, compares the file count with FILE_LIMIT, and fails the build if anything is wrong.
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

// Cloudflare's free plan allows 20,000 files per deployment. Workers Paid allows 100,000.
const FILE_LIMIT = 20_000;
// Also written in src/data/site.ts, astro.config.mjs and scripts/indexnow.mjs.
const SITE_URL = "https://rowdysearch.com";
// A description with fewer letters than this says too little about its page.
const SHORTEST_DESCRIPTION = 50;
// Only this many problems of each kind are printed, followed by how many more there are.
const PROBLEMS_SHOWN = 20;

const builtSite = path.resolve(import.meta.dirname, "../dist");
const files = filesIn(builtSite);
// Every file the way the site serves it: "/courses/mat-1213/index.html".
const served = new Set(files.map((file) => servedPathOf(file)));
// Every page's address: "/courses/mat-1213/". A page is a folder with an index.html in it.
const pages = [...served]
  .filter((servedPath) => servedPath.endsWith("/index.html"))
  .map((servedPath) => servedPath.slice(0, -"index.html".length));

const brokenLinks = new Map(); // a missing address -> the first page that links to it
const gluedWords = new Map(); // the glued words -> the first page they're on
const keptPages = new Map(); // a rule in _headers -> the first page it would keep
const searchProblems = []; // what search engines would read wrong: "what's wrong  (on which page)"
const pagesByTitle = new Map(); // a title -> the pages that have it
let linksChecked = 0;
let structuredDataBlocks = 0;
let addressesInSitemap = 0;

function filesIn(folder) {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(folder, entry.name);
    return entry.isDirectory() ? filesIn(full) : [full];
  });
}

// On Windows the folders in a file's path have "\" between them (path.sep). An address has "/".
function servedPathOf(file) {
  return `/${path.relative(builtSite, file).split(path.sep).join("/")}`;
}

function addressOf(file) {
  return servedPathOf(file).replace(/index\.html$/, "");
}

// True for a file ("/preview.png"), a page ("/about/"), or "/about" (Cloudflare sends it on).
function exists(address) {
  const clean = address.split("#")[0].split("?")[0]; // without a "#..." or "?..." at its end
  return served.has(clean) || served.has(`${clean}index.html`) || served.has(`${clean}/index.html`);
}

// A built file's text, or null when the build didn't make it. The name is like "robots.txt".
function builtFile(name) {
  return served.has(`/${name}`) ? readFileSync(path.join(builtSite, name), "utf8") : null;
}

// Each place the pattern is found, but only the part inside its ( ). A "(?:" bracket doesn't count.
function capturedIn(text, pattern) {
  const captured = [];
  for (const match of text.matchAll(pattern)) captured.push(match[1]);
  return captured;
}

function checkEveryPage() {
  for (const file of files) {
    if (!file.endsWith(".html")) continue;
    const page = readFileSync(file, "utf8");
    // "courses/mat-1213/index.html", for the messages
    const pageFile = path.relative(builtSite, file);
    // The "page not found" page has no address of its own and is kept out of search engines.
    if (!file.endsWith(`${path.sep}404.html`)) checkWhatSearchEnginesRead(addressOf(file), page);
    checkLinks(page, pageFile);
    checkGluedWords(page, pageFile);
  }
}

// Every link, picture, script and style a page asks this site for has to be there.
function checkLinks(page, pageFile) {
  for (const address of capturedIn(page, /(?:href|src)="(\/[^"]*)"/g)) {
    linksChecked++;
    if (!exists(address) && !brokenLinks.has(address)) brokenLinks.set(address, pageFile);
  }
}

// The build drops a line break between words and a link, which shows as "pages.See what". The
// fix is {" "} at the end of the line before the link.
// The pattern finds a letter, digit or punctuation mark right before a link, as in
// 'pages.<a href="/about/">See what', or a letter or digit right after one, as in '</a>and more'.
// The {0,30} only takes a few of the words that follow along, so the message shows where it is.
const GLUED = /[A-Za-z0-9.,;:]<a\s[^>]*>[^<]{0,30}|<\/a>[A-Za-z0-9][^<]{0,30}/g;

function checkGluedWords(page, pageFile) {
  // Scripts and styles aren't words anyone reads. [\s\S]*? is any text, line breaks too, up to
  // the first closing tag.
  const visible = page.replaceAll(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, "");
  for (const match of visible.matchAll(GLUED)) {
    const words = match[0];
    if (!gluedWords.has(words)) gluedWords.set(words, pageFile);
  }
}

// Pages must be fetched fresh every time, or a phone keeps showing the old one after an upload.
// Only files (pictures, scripts, styles) may be kept. A rule in _headers that keeps files and
// also matches a page's address is a mistake: "/extension/*" matched the page "/extension/".
//
// In _headers (from public/, read by Cloudflare), a rule is an address line, then indented lines:
//   /extension/*.webp
//     Cache-Control: public, max-age=86400
function checkCaching() {
  let rule = null; // the address line that the indented lines being read belong to
  for (const line of readFileSync(path.join(builtSite, "_headers"), "utf8").split("\n")) {
    if (line.startsWith("/")) rule = line.trim();
    else if (!/^\s/.test(line)) rule = null; // any other line that isn't indented ends the rule

    if (rule === null || !letsBrowsersKeep(line)) continue;
    const rulePattern = patternOf(rule);
    const page = pages.find((address) => rulePattern.test(address));
    if (page !== undefined) keptPages.set(rule, page);
  }
}

// True for "  Cache-Control: public, max-age=86400". max-age: seconds a browser may keep its copy.
function letsBrowsersKeep(line) {
  const maxAge = /^\s+Cache-Control:.*max-age=(\d+)/i.exec(line);
  return maxAge !== null && Number(maxAge[1]) !== 0;
}

// A rule's addresses as a pattern to test an address with: "/extension/*.webp" becomes
// ^/extension/.*\.webp$. In _headers, * stands for anything and :name for one piece of an address.
function patternOf(rule) {
  // A backslash goes before every mark a pattern would read as an instruction, like . and ?
  // ("$&" stands for the mark that was found). Not before *: the next line turns it into ".*".
  const literal = rule.replaceAll(/[.+?^${}()|[\]\\]/g, "\\$&");
  const withAnything = literal.replaceAll("*", ".*");
  const withPieces = withAnything.replaceAll(/:\w+/g, "[^/]+");
  return new RegExp(`^${withPieces}$`);
}

function checkWhatSearchEnginesRead(address, page) {
  const wrong = (what) => searchProblems.push(`${what}  (on ${address})`);

  const titles = capturedIn(page, /<title>([^<]*)<\/title>/g);
  if (titles.length !== 1 || titles[0].trim() === "") {
    wrong(`${titles.length} titles`);
  } else {
    const pagesWithTitle = pagesByTitle.get(titles[0]) ?? [];
    pagesWithTitle.push(address);
    pagesByTitle.set(titles[0], pagesWithTitle);
  }

  const descriptions = capturedIn(page, /<meta name="description" content="([^"]*)"/g);
  if (descriptions.length !== 1 || descriptions[0].length < SHORTEST_DESCRIPTION) {
    wrong(`no description, or one under ${SHORTEST_DESCRIPTION} letters`);
  }

  // The "canonical" link tells search engines which address is the page's real one: its own.
  const canonical = capturedIn(page, /<link rel="canonical" href="([^"]*)"/g);
  const isOwnAddress = canonical.length === 1 && canonical[0] === SITE_URL + address;
  if (!isOwnAddress) wrong(`its address is given as ${canonical[0]}`);

  // "og:image" is the picture an app shows when someone sends a link to the page.
  const previewTag = `<meta property="og:image" content="${SITE_URL}/preview.png"`;
  if (!page.includes(previewTag)) wrong("no preview picture");

  // JSON-LD: blocks of JSON in a page that tell search engines what the page is about, in the
  // words schema.org defines. The messages call it markup.
  const jsonLd = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g;
  for (const structuredData of capturedIn(page, jsonLd)) {
    structuredDataBlocks++;
    try {
      const context = JSON.parse(structuredData)["@context"];
      if (context !== "https://schema.org") wrong("markup without schema.org");
    } catch {
      wrong("markup that can't be read");
    }
  }
  // Pages under /subjects/, /courses/ and /professors/ say where they sit: Home > MAT > MAT 1213.
  // (The markup is written by JSON.stringify, so the text looked for has no spaces in it.)
  const isLookupPage = /^\/(subjects|courses|professors)\//.test(address);
  if (isLookupPage && !page.includes('"@type":"BreadcrumbList"')) wrong("no breadcrumb markup");
}

function checkSitemap() {
  // The index lists the sitemap's parts by their full address. Each is a file in the built site.
  const partFiles = addressesListedIn("sitemap-index.xml").map((partUrl) =>
    partUrl.replace(`${SITE_URL}/`, ""),
  );
  const inSitemap = partFiles.flatMap((partFile) => addressesListedIn(partFile));
  const listed = new Set(inSitemap);
  addressesInSitemap = listed.size;

  const pageAddresses = new Set(pages.map((address) => SITE_URL + address));
  for (const address of pageAddresses) {
    if (!listed.has(address)) searchProblems.push(`not in the sitemap  (${address})`);
  }
  for (const address of listed) {
    if (!pageAddresses.has(address)) {
      searchProblems.push(`in the sitemap but not a page  (${address})`);
    }
  }
  const listedTwice = inSitemap.length - listed.size;
  if (listedTwice !== 0) searchProblems.push(`${listedTwice} pages are in the sitemap twice`);

  const robots = readFileSync(path.join(builtSite, "robots.txt"), "utf8");
  if (!robots.includes(`Sitemap: ${SITE_URL}/sitemap-index.xml`)) {
    searchProblems.push("robots.txt doesn't point to the sitemap");
  }
  const guessedSitemap = builtFile("sitemap.xml");
  if (guessedSitemap === null || guessedSitemap !== builtFile("sitemap-index.xml")) {
    searchProblems.push("/sitemap.xml isn't the same list as /sitemap-index.xml");
  }
}

// The addresses in one sitemap file, each between <loc> and </loc>. indexnow.mjs reads it alike.
function addressesListedIn(sitemapFile) {
  const sitemap = readFileSync(path.join(builtSite, sitemapFile), "utf8");
  return capturedIn(sitemap, /<loc>([^<]*)<\/loc>/g);
}

function checkPreviewAndKey() {
  if (!served.has("/preview.png")) {
    searchProblems.push("the preview picture, /preview.png, is missing");
  }

  // IndexNow (scripts/indexnow.mjs) proves the site is ours with a key file: 8 to 128 letters
  // a-f, digits, and dashes.
  const keyFile = builtFile("indexnow-key.txt");
  const indexNowKey = keyFile === null ? "" : keyFile.trim();
  if (!/^[a-f0-9-]{8,128}$/.test(indexNowKey)) {
    searchProblems.push("the IndexNow key file, /indexnow-key.txt, is missing or isn't a key");
  }
}

function checkTitlesDiffer() {
  for (const [title, pagesWithTitle] of pagesByTitle) {
    if (pagesWithTitle.length > 1) {
      const count = pagesWithTitle.length;
      const firstThree = pagesWithTitle.slice(0, 3).join(", ");
      searchProblems.push(`${count} pages share the title "${title}"  (${firstThree})`);
    }
  }
}

// Prints the first few problems of one kind, and how many more there are.
function printProblems(problems) {
  for (const problem of problems.slice(0, PROBLEMS_SHOWN)) console.error(`  ${problem}`);
  const notShown = problems.length - PROBLEMS_SHOWN;
  if (notShown > 0) console.error(`  ...and ${notShown.toLocaleString()} more`);
}

// Prints what was found. Any problem ends the script with exit code 1, which fails the build.
function report() {
  const megabytes = files.reduce((total, file) => total + statSync(file).size, 0) / 1_000_000;
  const fileCount = files.length.toLocaleString();
  const underLimit = (FILE_LIMIT - files.length).toLocaleString();
  const limit = FILE_LIMIT.toLocaleString();
  console.log(
    `${fileCount} files (${megabytes.toFixed(0)} MB), ${underLimit} under the limit of ${limit}.`,
  );

  console.log(`${linksChecked.toLocaleString()} links checked, ${brokenLinks.size} broken.`);
  printProblems([...brokenLinks].map(([address, page]) => `${address}  (linked from ${page})`));

  console.log(`${gluedWords.size} places where words are glued to a link.`);
  printProblems([...gluedWords].map(([words, page]) => `${words}  (on ${page})`));

  console.log(`${keptPages.size} pages that browsers would keep instead of fetching fresh.`);
  printProblems(
    [...keptPages].map(
      ([rule, page]) => `the rule ${rule} in public/_headers also matches the page ${page}`,
    ),
  );

  const sitemapCount = addressesInSitemap.toLocaleString();
  const blockCount = structuredDataBlocks.toLocaleString();
  const problemCount = searchProblems.length;
  console.log(
    `${sitemapCount} pages in the sitemap, ${blockCount} blocks of markup read, ${problemCount} problems with what search engines read.`,
  );
  printProblems(searchProblems);

  if (files.length > FILE_LIMIT) {
    console.error(
      `The site is over Cloudflare's free limit of ${limit} files. Workers Paid allows 100,000.`,
    );
    process.exit(1);
  }
  const foundProblems =
    brokenLinks.size > 0 || gluedWords.size > 0 || keptPages.size > 0 || searchProblems.length > 0;
  if (foundProblems) process.exit(1);
}

// checkEveryPage() goes first: it collects the titles that checkTitlesDiffer() compares.
checkEveryPage();
checkCaching();
checkSitemap();
checkPreviewAndKey();
checkTitlesDiffer();
report();
