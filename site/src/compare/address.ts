import type { ComparedItem } from "../../../src/page.ts";
import { classPath, coursePath, courseSlug, professorPath } from "../search/urls.ts";

// What Analytical Mode is comparing lives in its address, so a comparison can be bookmarked or
// sent to a friend:
//
//   /compare/?s=c.cs-2123,k.john-heaps.cs-2123,p.john-heaps
//
// Each piece is one thing on the charts, in order: "p." a professor, "c." a whole course, and
// "k." one professor's class (not "c", which is the course). The names are the same slugs the
// pages' own addresses use.

const COMPARE_PATH = "/compare/";

type SlugOf = (professorName: string) => string;

// "mat-1213" -> "MAT 1213". A course code is always a subject and a number, so its slug has
// exactly one hyphen to turn back into a space.
function courseCodeOf(slug: string): string {
  return slug.toUpperCase().replace("-", " ");
}

export function encodeItems(items: ComparedItem[], slugOf: SlugOf): string {
  return items
    .map((item) => {
      if (item.type === "professor") return `p.${slugOf(item.professorName)}`;
      if (item.type === "course") return `c.${courseSlug(item.courseCode)}`;
      return `k.${slugOf(item.professorName)}.${courseSlug(item.courseCode)}`;
    })
    .join(",");
}

// Reads the "s" part of the address back. Anything it doesn't recognize is skipped, so an old or
// mistyped link still opens with whatever in it is real.
// `nameOfSlug` and `exists` are the store's (store.ts).
export function decodeItems(
  text: string,
  nameOfSlug: (slug: string) => string | undefined,
  exists: (item: ComparedItem) => boolean,
): ComparedItem[] {
  const items: ComparedItem[] = [];
  for (const piece of text.split(",")) {
    const item = decodeItem(piece, nameOfSlug);
    if (item !== null && exists(item)) items.push(item);
  }
  return items;
}

// One piece of the address as an item, or null when it isn't in a shape this knows.
function decodeItem(
  piece: string,
  nameOfSlug: (slug: string) => string | undefined,
): ComparedItem | null {
  const parts = piece.split("."); // "k.john-heaps.cs-2123" -> ["k", "john-heaps", "cs-2123"]
  const kind = parts[0];

  if (kind === "c") {
    const slugOfCourse = parts[1];
    if (!slugOfCourse) return null;
    return { type: "course", courseCode: courseCodeOf(slugOfCourse) };
  }

  if (kind === "p" || kind === "k") {
    const slugOfProfessor = parts[1];
    if (!slugOfProfessor) return null;
    const professorName = nameOfSlug(slugOfProfessor);
    if (professorName === undefined) return null;
    if (kind === "p") return { type: "professor", professorName };

    const slugOfCourse = parts[2];
    if (!slugOfCourse) return null;
    return { type: "class", professorName, courseCode: courseCodeOf(slugOfCourse) };
  }

  return null;
}

export function compareUrl(items: ComparedItem[], slugOf: SlugOf): string {
  return items.length === 0 ? COMPARE_PATH : `${COMPARE_PATH}?s=${encodeItems(items, slugOf)}`;
}

export function pageUrl(item: ComparedItem, slugOf: SlugOf): string {
  if (item.type === "professor") return professorPath(slugOf(item.professorName));
  if (item.type === "course") return coursePath(item.courseCode);
  return classPath(slugOf(item.professorName), item.courseCode);
}
