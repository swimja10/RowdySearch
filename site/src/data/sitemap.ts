import { classUrl, courseUrl, professorUrl, subjectUrl } from "./addresses.ts";
import { loadCatalog } from "./catalog.ts";
import { dataDate, loadData } from "./professors.ts";
import { SITE_URL } from "./site.ts";

// The sitemap: the list of every page, for search engines. It's split by kind of page, and
// /sitemap-index.xml lists the parts. It doesn't have to be split at this size (one file may list
// 50,000 addresses), but split, a search engine can report on each kind of page by itself.
// scripts/check-site.mjs fails the build when a page is missing from it or it lists one that
// isn't there.

// The pages that aren't made from the data. A new one has to be added here.
const PAGES = [
  "/",
  "/subjects/",
  "/professors/",
  "/compare/",
  "/extension/",
  "/about/",
  "/data/",
  "/contact/",
  "/privacy/",
];

// "as const" keeps the exact names, so that SitemapPart can be made from them: it is
// "pages" | "subjects" | "courses" | "professors" | "classes", and can't drift from the list.
export const SITEMAP_PARTS = ["pages", "subjects", "courses", "professors", "classes"] as const;
export type SitemapPart = (typeof SITEMAP_PARTS)[number];

const XML_FIRST_LINE = `<?xml version="1.0" encoding="UTF-8"?>`;
// Says which format the file is in. It is a name that looks like an address; nothing is fetched.
const SITEMAP_FORMAT = "http://www.sitemaps.org/schemas/sitemap/0.9";

function addressesIn(part: SitemapPart): string[] {
  const professors = Object.values(loadData().professors);
  if (part === "pages") return PAGES;
  if (part === "subjects") return [...loadCatalog().subjects.keys()].map(subjectUrl);
  if (part === "courses") return [...loadCatalog().courses.keys()].map(courseUrl);
  if (part === "professors") return professors.map((professor) => professorUrl(professor.name));

  // "classes": each professor's version of each course they have taught.
  const classAddresses: string[] = [];
  for (const professor of professors) {
    for (const course of professor.courses) {
      classAddresses.push(classUrl(professor.name, course.code));
    }
  }
  return classAddresses;
}

// One part of the sitemap. Each page is one line of it:
//   <url><loc>https://rowdysearch.com/courses/mat-1213/</loc><lastmod>2026-11-17</lastmod></url>
// Only the pages made from the data get a date: the day the data was built.
export function sitemapPart(part: SitemapPart): string {
  const lastModified = part === "pages" ? "" : `<lastmod>${dataDate()}</lastmod>`;
  const entries = addressesIn(part).map((address) => {
    const fullAddress = inXml(SITE_URL + address);
    return `<url><loc>${fullAddress}</loc>${lastModified}</url>`;
  });
  const opening = `${XML_FIRST_LINE}\n<urlset xmlns="${SITEMAP_FORMAT}">`;
  return `${opening}\n${entries.join("\n")}\n</urlset>\n`;
}

// XML reads &, < and > as its own marks, so an address has to spell them this way.
function inXml(text: string): string {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

// The list of the parts. Each part is one line of it (shown here on two):
//   <sitemap><loc>https://rowdysearch.com/sitemap-courses.xml</loc>
//   <lastmod>2026-11-17</lastmod></sitemap>
export function sitemapIndex(): string {
  const lastModified = `<lastmod>${dataDate()}</lastmod>`;
  const entries = SITEMAP_PARTS.map((part) => {
    const partUrl = `${SITE_URL}/sitemap-${part}.xml`;
    return `<sitemap><loc>${partUrl}</loc>${lastModified}</sitemap>`;
  });
  const opening = `${XML_FIRST_LINE}\n<sitemapindex xmlns="${SITEMAP_FORMAT}">`;
  return `${opening}\n${entries.join("\n")}\n</sitemapindex>\n`;
}
