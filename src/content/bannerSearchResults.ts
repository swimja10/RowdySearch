// Banner's class search results, in Browse Classes and in Register for Classes' Find Classes tab:
//   Subj ("CS") | Crse ("1083") | ... | Instructor ("Almaawi, Alyas (Primary)") | ...
//   | Linked Sections | ...
import type { CourseSection } from "../page.ts";
import type { CellFinder } from "./searchColumn.ts";

export const BANNER_RESULTS_COLUMNS = ["Subj", "Crse", "Instructor"];

// The table's columns already fill its whole width, so a new column would get no room. The Search
// buttons go in Linked Sections instead, which is empty except for courses with a lab or
// recitation. Those keep their "View Linked" button under ours, since it's how you add the lecture
// and lab together.
export const BANNER_RESULTS_BUTTON_COLUMN = "Linked Sections";

// Nothing here has to wait. It's async because every table's reader gives a Promise (see
// SectionReader).
export async function readBannerResultsSection(cellUnder: CellFinder): Promise<CourseSection> {
  const instructor = primaryInstructor(cellUnder("Instructor"));
  const subject = cellUnder("Subj").textContent!.trim();
  const courseNumber = cellUnder("Crse").textContent!.trim();

  return { instructor, courseCode: `${subject} ${courseNumber}` };
}

// Each instructor's name is a link, and the main instructor's is followed by "(Primary)":
//   <a>Almaawi, Alyas</a> (Primary) <br>
// "" when the section has no instructor yet.
function primaryInstructor(instructorCell: HTMLTableCellElement): string {
  const nameLinks = [...instructorCell.querySelectorAll("a")];
  // A link's nextSibling is whatever comes right after it in the cell: here, the text
  // " (Primary) ".
  const primaryLink = nameLinks.find((link) => link.nextSibling?.textContent?.includes("Primary"));
  const mainLink = primaryLink ?? nameLinks[0];
  return mainLink?.textContent?.trim() ?? "";
}
