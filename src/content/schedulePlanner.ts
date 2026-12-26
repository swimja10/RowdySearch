// Schedule Planner's section tables and Shopping Cart. Both have these columns:
//   ... | Subject ("MAT") | Course ("1213") | Instructor ("Beatty, Sean Padraic") | ...
import type { CourseSection } from "../page.ts";
import type { CellFinder } from "./searchColumn.ts";

export const SCHEDULE_PLANNER_COLUMNS = ["Subject", "Course", "Instructor"];

// Nothing here has to wait. It's async because every table's reader gives a Promise (see
// SectionReader).
export async function readSchedulePlannerSection(cellUnder: CellFinder): Promise<CourseSection> {
  const instructorCell = cellUnder("Instructor");
  // Each instructor's name is in its own <span>. A section with two instructors has two, so use
  // the first one. A cell with no <span> is read whole.
  const firstInstructor = instructorCell.querySelector("span") ?? instructorCell;
  const subject = cellUnder("Subject").textContent!.trim();
  const courseNumber = cellUnder("Course").textContent!.trim();

  return {
    instructor: firstInstructor.textContent!.trim(),
    courseCode: `${subject} ${courseNumber}`,
  };
}
