import type { CourseSection, Page } from "../page.ts";
import { search, sharesEveryWord, type SearchIndex } from "../searcher.ts";

// Which page a registration table's Search button opens:
//   the professor's class page, if they've taught this course before
//   their professor page, if they haven't
//   the course page with everyone who teaches it, if the instructor isn't in our data ("Staff")
export function pageForSection(section: CourseSection, searchIndex: SearchIndex): Page {
  const name = firstAndLastName(section.instructor);
  // The search is loose: it allows typos, and it looks in course titles too ("Staff" finds
  // Staffing courses). So only the matches whose professor has both names are kept.
  // Careful: sharesEveryWord matches a name the way it matches a course code, so an instructor
  // "Leeson" who isn't in the data passes for a professor "Lee".
  const professorMatches = search(searchIndex, name).filter((match) =>
    sharesEveryWord(name, match.professor),
  );
  // Compared word by word rather than with ===, so the code's spacing and capitals don't matter.
  const classMatch = professorMatches.find((match) => {
    return sharesEveryWord(section.courseCode, match.course);
  });

  if (classMatch) {
    return { type: "class", professorName: classMatch.professor, courseCode: classMatch.course };
  }
  if (professorMatches.length > 0) {
    return { type: "professor", professorName: professorMatches[0].professor };
  }
  return { type: "course", courseCode: section.courseCode };
}

// "Beatty, Sean Padraic" -> "Sean Beatty". The grade data leaves out middle names.
// "Staff" has no comma, so it stays "Staff" (after a space), which is nobody's name.
function firstAndLastName(instructor: string): string {
  const [lastName, givenNames = ""] = instructor.split(",");
  const firstName = givenNames.trim().split(" ")[0];
  return `${firstName} ${lastName}`;
}
