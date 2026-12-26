// Banner's Register for Classes "Summary" table:
//   Title | Details ("CS 2113, 901") | Hours | CRN ("26006") | Schedule Type | Status | Action
// It doesn't show the instructor, so we ask Banner for it the same way Banner's own
// "Instructor/Meeting Times" tab does.
import type { CourseSection } from "../page.ts";
import type { CellFinder } from "./searchColumn.ts";

export const BANNER_SUMMARY_COLUMNS = ["Title", "Details", "CRN"];

// The address Banner's "Instructor/Meeting Times" tab loads (seen in the browser's Network tools).
const FACULTY_URL = "/StudentRegistrationSsb/ssb/searchResults/getFacultyMeetingTimes";

// The part of Banner's answer we use. "fmt" is Banner's own name, with one entry per meeting time:
//   { fmt: [{ faculty: [{ displayName: "Beatty, Sean", primaryIndicator: true }] }] }
type FacultyMeetingTimes = { fmt: MeetingTime[] };
type MeetingTime = { faculty: Instructor[] };
type Instructor = { displayName: string; primaryIndicator: boolean };

export async function readBannerSection(cellUnder: CellFinder): Promise<CourseSection> {
  // "CS 2113, 901" -> "CS 2113"
  const courseCode = cellUnder("Details").textContent!.split(",")[0].trim();
  const crn = cellUnder("CRN").textContent!.trim();
  // The term (Banner's number for a semester) is only in the title's link, which holds "term,CRN":
  // <a data-attributes="202710,26006">. dataset.attributes reads that data-attributes value.
  const titleLink = cellUnder("Title").querySelector("a");
  const termAndCrn = titleLink?.dataset.attributes ?? "";
  const term = termAndCrn.split(",")[0];

  return { instructor: await instructorOf(term, crn), courseCode };
}

// "Last, First" for the section's main instructor, or "" if Banner doesn't say.
async function instructorOf(term: string, crn: string): Promise<string> {
  try {
    const response = await fetch(`${FACULTY_URL}?term=${term}&courseReferenceNumber=${crn}`, {
      headers: { "X-Synchronizer-Token": synchronizerToken() },
    });
    const meetingTimes: FacultyMeetingTimes = await response.json();

    // Every instructor of every meeting time, in one list.
    const instructors = meetingTimes.fmt.flatMap((meetingTime) => meetingTime.faculty);
    const primaryInstructor = instructors.find((instructor) => instructor.primaryIndicator);
    const mainInstructor = primaryInstructor ?? instructors[0];
    return mainInstructor?.displayName ?? "";
  } catch {
    // Any failure lands here (Banner refusing too). The sidebar then shows everyone who teaches
    // the course.
    return "";
  }
}

// Banner puts this security token on the page and sends it with all of its own requests,
// which is how it knows a request came from its own page. So ours carries it too.
function synchronizerToken(): string {
  return document.querySelector<HTMLMetaElement>('meta[name="synchronizerToken"]')?.content ?? "";
}
