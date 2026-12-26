// How a page's address is made from a professor's slug and a course code. It's separate from
// data/addresses.ts so the search can use it in the browser without loading every professor's slug.

// The address a professor gets when nothing else has it: "Bülent Temel" -> "bulent-temel".
// scripts/update-slugs.mjs makes them the same way, and adds "-2" when two names make the same
// address. The two copies are meant to match. Nothing breaks if they drift apart: the slim index
// stores any slug this function wouldn't make (see slimIndex.ts), so it would only get bigger.
export function defaultSlug(professorName: string): string {
  return (
    professorName
      .normalize("NFKD") // splits "ü" into "u" and its accent mark
      .replace(/[\u0300-\u036f]/g, "") // drops the accent marks
      .toLowerCase()
      // each run of anything that isn't a letter or a digit becomes one "-"
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
  ); // no "-" at the start or the end
}

// "MAT 1213" -> "MAT"
export function subjectOf(courseCode: string): string {
  return courseCode.split(" ")[0];
}

// "MAT 1213" -> "mat-1213"
export function courseSlug(courseCode: string): string {
  return courseCode.toLowerCase().replace(/\s+/g, "-");
}

export function professorPath(professorSlug: string): string {
  return `/professors/${professorSlug}/`;
}

// One professor's version of one course.
export function classPath(professorSlug: string, courseCode: string): string {
  return `/professors/${professorSlug}/${courseSlug(courseCode)}/`;
}

export function coursePath(courseCode: string): string {
  return `/courses/${courseSlug(courseCode)}/`;
}
