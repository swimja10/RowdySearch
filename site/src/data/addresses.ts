import slugs from "../../slugs.json";
import { classPath, coursePath, courseSlug, professorPath, subjectOf } from "../search/urls.ts";

// Every page's address. Addresses are lowercase, guessable from a name or a course code, and
// never change once published.
//
// What an address looks like ("/professors/<slug>/") is written in search/urls.ts, because the
// search in the browser makes addresses too and must not load every professor's slug. The
// functions there start from a slug. The ones here start from a professor's name.

// Passed on from search/urls.ts, so pages get everything about addresses from this one file.
export { courseSlug, subjectOf };

// { "Sean Beatty": "sean-beatty", ... }
const professorSlugs: Record<string, string> = slugs;

// "Sean Beatty" -> "sean-beatty". Professors' addresses are kept in slugs.json (see
// scripts/update-slugs.mjs), so they stay the same even if the way they're made changes.
export function professorSlug(professorName: string): string {
  const slug = professorSlugs[professorName];
  if (slug === undefined) {
    throw new Error(`${professorName} has no address in slugs.json. Run "npm run slugs" in site/.`);
  }
  return slug;
}

// "Sean Beatty" -> "/professors/sean-beatty/"
export function professorUrl(professorName: string): string {
  return professorPath(professorSlug(professorName));
}

// One professor's version of one course:
// "Sean Beatty", "MAT 1213" -> "/professors/sean-beatty/mat-1213/"
export function classUrl(professorName: string, courseCode: string): string {
  return classPath(professorSlug(professorName), courseCode);
}

// "MAT 1213" -> "/courses/mat-1213/"
export function courseUrl(courseCode: string): string {
  return coursePath(courseCode);
}

// "MAT" -> "mat"
export function subjectSlug(subject: string): string {
  return subject.toLowerCase();
}

export function subjectUrl(subject: string): string {
  return `/subjects/${subjectSlug(subject)}/`;
}
