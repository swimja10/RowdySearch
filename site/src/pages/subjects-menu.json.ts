import type { APIRoute } from "astro";
import { loadColleges } from "../data/colleges.ts";

// Writes /subjects-menu.json, what the header's Subjects menu shows. It is one file that every
// page shares, downloaded the first time someone opens the menu. Written into every page instead,
// it would add its size about 19,000 times.
export const GET: APIRoute = () =>
  new Response(JSON.stringify(loadColleges()), {
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
