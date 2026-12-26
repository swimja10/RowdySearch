import type { ComparedItem } from "../page.ts";
import {
  nameWordsNotSearched,
  queryNamesPerson,
  sharesAWord,
  sharesEveryWord,
  titleDistance,
  wordsBesidesName,
  type Match,
} from "../searcher.ts";
import { findCourse, gradesOf } from "./courses.ts";
import { lastTaughtRank, type Professor } from "./gradeData.ts";
import { countStudents } from "./grades.ts";

// Where pressing Enter takes you, based on what the search names:
//   "Sean Beatty"                    -> his professor page
//   "Beatty MAT 1213"                -> his MAT 1213 class page
//   "linear algebra" or "MAT1213"    -> the course page, with everyone who teaches it
// Analytical Mode uses the same rule to pick what Enter adds. Returns null when nothing matched.
// `results` is what search() in searcher.ts found for `query`, best first. A ComparedItem (page.ts)
// is one of those three kinds of page.
export function pageForSearch(
  query: string,
  results: Match[],
  professors: Record<string, Professor>,
): ComparedItem | null {
  if (results.length === 0) return null;

  // Everything tied with the best score. ("===" is safe: the same matches always add up to exactly
  // the same score.)
  const bestMatches = results.filter((match) => match.score === results[0].score);

  // A course code ("HUM 4433") means that course, even when a professor's name shares a word
  // (Sue Hum).
  if (bestMatches.some((match) => queryIsCourseCode(query, match.course))) {
    return { type: "course", courseCode: closestCourse(bestMatches, query, professors) };
  }

  // The likeliest professor and course. Whether the search names either is checked below.
  const bestMatch = closestName(bestMatches, query);
  const professor = professors[bestMatch.professor];
  // "!" tells TypeScript the course is there. It is: the match came from this professor's courses.
  const course = findCourse(professor, bestMatch.course)!;
  const titles = course.offerings.flatMap((offering) => offering.titles);
  const courseText = [course.code, ...titles].join(" ");

  const queryNamesProfessor = queryNamesPerson(query, professor.name);
  // Words that are part of the name don't count toward the course too ("Chen" isn't "Chem").
  // For Sean Beatty, "beatty mat 1213" leaves "mat 1213".
  const queryWithoutName = wordsBesidesName(query, professor.name).join(" ");
  const queryNamesCourse = sharesAWord(queryWithoutName, courseText);

  if (queryNamesProfessor && queryNamesCourse) {
    return { type: "class", professorName: professor.name, courseCode: course.code };
  }
  if (queryNamesProfessor) {
    return { type: "professor", professorName: professor.name };
  }
  return { type: "course", courseCode: closestCourse(bestMatches, query, professors) };
}

// The results with the ones on the page Enter opens moved to the top, so the list starts where
// Enter goes.
export function withPageFirst(results: Match[], page: ComparedItem | null): Match[] {
  if (page === null) return results;
  const isOnPage = (match: Match) => {
    if (page.type === "professor") return match.professor === page.professorName;
    if (page.type === "course") return match.course === page.courseCode;
    return match.professor === page.professorName && match.course === page.courseCode;
  };
  return [...results.filter(isOnPage), ...results.filter((match) => !isOnPage(match))];
}

// Several names can match equally well ("Carlos Rodriguez" is also in "Carlos Montoya Rodriguez"),
// so take the one with the fewest name words you didn't type. sort() never reorders ties, so
// among those it's the one search() put first.
function closestName(matches: Match[], query: string): Match {
  const extraNameWords = (match: Match) => nameWordsNotSearched(match.professor, query).length;
  return [...matches].sort((first, second) => extraNameWords(first) - extraNameWords(second))[0];
}

// True when the search is the course's code and nothing more, written any way: "HUM 4433",
// "math 1213", "CS1083". Not "beatty mat 1213": the code has no "beatty".
// It has to have the course number, or "databases" would be a DA course and "statics" an STA one.
function queryIsCourseCode(query: string, courseCode: string): boolean {
  const hasCourseNumber = /\d{3}/.test(query); // three digits in a row
  return hasCourseNumber && sharesEveryWord(query, courseCode);
}

// One course the search could mean, with what closestCourse ranks the courses by.
type CourseChoice = {
  code: string;
  titles: Set<string>;
  codeMatches: boolean; // the search is this course's code
  closestTitleDistance: number; // how far its closest title is from the search (titleDistance)
  students: number;
  lastTaught: number; // a semesterRank
};

// Several courses can match equally well. In order, prefer:
//   1. the course whose code has everything you typed ("AST 4953", not PHY 4953)
//   2. a title close to what you typed that many students take: each extra title word
//      ("Data Structures", not "C++ and Data Structures") counts as much as 8 times the students,
//      so "physics 1" is Algebra-based Physics I, not the far smaller Mathematical Physics I
//   3. the course taught most recently
function closestCourse(
  matches: Match[],
  query: string,
  professors: Record<string, Professor>,
): string {
  const choices = withRenumberedCoursesMerged(courseChoices(matches, query, professors));
  // Each line is one of the rules above. When it comes out 0 (a tie), "||" moves on to the next
  // line. Number(true) is 1 and Number(false) is 0.
  choices.sort(
    (first, second) =>
      Number(second.codeMatches) - Number(first.codeMatches) || // 1.
      distanceGivenSize(first) - distanceGivenSize(second) || // 2.
      second.lastTaught - first.lastTaught,
  ); // 3.
  return choices[0].code;
}

// Rule 2 as one number, where lower is better: the title's distance, less a bonus for a big course.
// The bonus is log2(1 + students) / 3, which grows by 1 each time the students multiply by 8
// (2 x 2 x 2). npm run test:search holds the 3 in place: with a 1, "databases" opens the wrong
// course there.
function distanceGivenSize(choice: CourseChoice): number {
  return choice.closestTitleDistance - Math.log2(1 + choice.students) / 3;
}

// One choice for each course among the matches. Each match adds its professor's title, students
// and last semester.
function courseChoices(
  matches: Match[],
  query: string,
  professors: Record<string, Professor>,
): CourseChoice[] {
  const choices = new Map<string, CourseChoice>();
  for (const match of matches) {
    const course = findCourse(professors[match.professor], match.course)!;
    const choice = choices.get(match.course) ?? {
      code: course.code,
      titles: new Set<string>(),
      codeMatches: queryIsCourseCode(query, course.code),
      closestTitleDistance: Infinity,
      students: 0,
      lastTaught: 0,
    };
    choice.titles.add(course.title);
    choice.closestTitleDistance = Math.min(
      choice.closestTitleDistance,
      titleDistance(course.title, query),
    );
    choice.students += countStudents(gradesOf(course.offerings));
    choice.lastTaught = Math.max(choice.lastTaught, lastTaughtRank(course));
    choices.set(match.course, choice);
  }
  return [...choices.values()];
}

// UTSA renumbers courses and keeps their titles (Calculus I went from MAT 1214 to MAT 1213).
// Courses that share a title are one choice, under the newest number, with all of their students.
// A course cross-listed under two numbers at once (Ecology is BIO 3283 and ES 3033) goes under
// the one more students have taken, rather than whichever was found first.
function withRenumberedCoursesMerged(choices: CourseChoice[]): CourseChoice[] {
  const merged: CourseChoice[] = [];
  const newestFirst = [...choices].sort(
    (first, second) => second.lastTaught - first.lastTaught || second.students - first.students,
  );
  for (const choice of newestFirst) {
    const sameCourse = merged.find((kept) => sharesATitle(kept, choice));
    if (sameCourse === undefined) {
      // A copy, so that adding to it below doesn't change the choice that was passed in.
      merged.push({ ...choice, titles: new Set(choice.titles) });
      continue;
    }
    // sameCourse came first in newestFirst, so its code and lastTaught are the ones to keep.
    if (choice.codeMatches) sameCourse.codeMatches = true;
    sameCourse.closestTitleDistance = Math.min(
      sameCourse.closestTitleDistance,
      choice.closestTitleDistance,
    );
    sameCourse.students += choice.students;
  }
  return merged;
}

function sharesATitle(kept: CourseChoice, choice: CourseChoice): boolean {
  return [...choice.titles].some((title) => kept.titles.has(title));
}
