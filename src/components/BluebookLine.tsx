import type { Bluebook } from "../utils/courses.ts";
import { formatRating } from "../utils/format.ts";

type BluebookLineProps = {
  bluebook: Bluebook;
};

// "Bluebook 4.6 / 5" in a row of a list. The row leaves it out when there are no Bluebook results.
export function BluebookLine({ bluebook }: BluebookLineProps) {
  if (bluebook.sectionCount === 0) return null;
  return <span className="text-zinc-400">{formatRating("Bluebook", bluebook.instructor)}</span>;
}
