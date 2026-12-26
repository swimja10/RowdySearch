import type { APIRoute } from "astro";
import { SITEMAP_PARTS, sitemapPart, type SitemapPart } from "../data/sitemap.ts";

// Writes one file for each part of the sitemap: /sitemap-professors.xml, /sitemap-classes.xml, ...
// How Astro makes files from [brackets], getStaticPaths() and GET: see compare-data/[file].json.ts.
export function getStaticPaths() {
  return SITEMAP_PARTS.map((part) => ({ params: { part } }));
}

export const GET: APIRoute = ({ params }) => {
  // Astro only knows that params.part is text. It is always one of SITEMAP_PARTS, because
  // getStaticPaths() above is where it comes from, and "as SitemapPart" says so.
  const part = params.part as SitemapPart;
  return new Response(sitemapPart(part), {
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
};
