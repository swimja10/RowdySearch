import type { APIRoute } from "astro";
import { sitemapIndex } from "../data/sitemap.ts";

// Writes /sitemap-index.xml, which lists the parts of the sitemap. robots.txt points here.
// Astro runs GET once, during the build, and saves what it returns as the file.
export const GET: APIRoute = () =>
  new Response(sitemapIndex(), { headers: { "Content-Type": "application/xml; charset=utf-8" } });
