import type { APIRoute } from "astro";
import { sitemapIndex } from "../data/sitemap.ts";

// Writes /sitemap.xml, the address tools guess when they don't read robots.txt. It is the same
// list as /sitemap-index.xml. Astro runs GET once, during the build, and saves what it returns.
export const GET: APIRoute = () =>
  new Response(sitemapIndex(), { headers: { "Content-Type": "application/xml; charset=utf-8" } });
