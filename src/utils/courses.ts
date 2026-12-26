// Questions the pages ask about professors and courses: who taught a course, what it's called,
// and its grades, Bluebook and Rate My Professors numbers.
import { search, type SearchIndex } from "../searcher.ts";
import { lastTaughtRank, type ClassOffering, type Course, type Professor } from "./gradeData.ts";
import { addGrades, type GradeCounts } from "./grades.ts";
import { semesterRank } from "./semesters.ts";
import { average, median } from "./statistics.ts";

// One professor who has taught a course, with their own record of it.
export type Teacher = {
  professor: Professor;
  course: Course;
};

// Bluebook numbers over every section that has results:
// the average for one professor (averageBluebook), the median for a whole course (medianBluebook).
export type Bluebook = {
  instructor: number | null; // out of 5, null when no section has results
  course: number | null;
  sectionCount: number;
};

// One teacher's class in one semester.
type TeacherOffering = { teacher: Teacher; offering: ClassOffering };

type CourseRmp = {
  rating: number | null;
  difficulty: number | null;
  wouldTakeAgainPercent: number | null;
  professorCount: number; // professors who teach it and are on Rate My Professors
};

export function findCourse(professor: Professor, courseCode: string): Course | undefined {
  return professor.courses.find((course) => course.code === courseCode);
}

export function allOfferings(professor: Professor): ClassOffering[] {
  return professor.courses.flatMap((course) => course.offerings);
}

// Everyone who has taught a course, whoever taught it most recently first.
export function teachersOf(
  courseCode: string,
  professors: Record<string, Professor>,
  searchIndex: SearchIndex,
): Teacher[] {
  // Searching for the code finds every professor's entry for the course, since a code always
  // matches itself in full. Other courses with both words are found too (ACC 3033 finds BLW 3033,
  // "Business Law for Accountants") and are dropped. Don't swap this for a loop over professors:
  // teachers who tie in the sort below stay in search()'s order, and the pages show that order.
  const teachers = search(searchIndex, courseCode)
    .filter((match) => match.course === courseCode)
    .map((match) => {
      const professor = professors[match.professor];
      // "!" tells TypeScript the course is there. It is: the match came from this professor's
      // courses.
      return { professor, course: findCourse(professor, courseCode)! };
    });

  return teachers.sort((first, second) => {
    return lastTaughtRank(second.course) - lastTaughtRank(first.course);
  });
}

// What a course's page calls it: the name most of the professors who taught it most recently use.
// A topics course (like ARC 3433) has none, since each of them teaches their own topic.
// `teachers` is what teachersOf returned: at least one teacher, the most recent first.
export function courseName(teachers: Teacher[]): string | null {
  const newestSemester = teachers[0].course.offerings[0].semester;
  const titles = teachers
    .filter((teacher) => teacher.course.offerings[0].semester === newestSemester)
    .map((teacher) => teacher.course.title);

  const uses = new Map<string, number>();
  for (const title of titles) uses.set(title, (uses.get(title) ?? 0) + 1);

  let mostUsedTitle = titles[0];
  let mostUses = 0;
  for (const [title, useCount] of uses) {
    if (useCount > mostUses) {
      mostUsedTitle = title;
      mostUses = useCount;
    }
  }

  // A topics course: three or more professors that semester (two aren't enough to tell), and no
  // title that more than half of them use.
  const isTopicsCourse = titles.length >= 3 && mostUses * 2 <= titles.length;
  return isTopicsCourse ? null : mostUsedTitle;
}

export function gradesOf(offerings: ClassOffering[]): GradeCounts {
  return addGrades(offerings.map((offering) => offering.grades));
}

export function averageBluebook(offerings: ClassOffering[]): Bluebook {
  const evaluations = offerings.flatMap((offering) => offering.evaluations);

  return {
    instructor: average(evaluations.map((evaluation) => evaluation.instructor)),
    course: average(evaluations.map((evaluation) => evaluation.course)),
    sectionCount: evaluations.length,
  };
}

// The newest semester anyone has a syllabus up for a course, and whose class it was. When two
// professors posted one that semester, it's the one listed first (the most recent teacher).
export function latestSyllabus(teachers: Teacher[]): TeacherOffering | null {
  let latest: TeacherOffering | null = null;
  for (const teacher of teachers) {
    // Offerings are newest first, so this is the teacher's newest one with a syllabus.
    const offering = teacher.course.offerings.find((each) => each.syllabi.length > 0);
    if (offering === undefined) continue;

    const isNewer =
      latest === null || semesterRank(offering.semester) > semesterRank(latest.offering.semester);
    if (isNewer) latest = { teacher, offering };
  }
  return latest;
}

// A whole course's Bluebook and Rate My Professors numbers, on its course page and in Analytical
// Mode alike: the median section and the median professor, so one unusual professor can't pull
// them far.
export function medianBluebook(teachers: Teacher[]): Bluebook {
  const offerings = teachers.flatMap((teacher) => teacher.course.offerings);
  const evaluations = offerings.flatMap((offering) => offering.evaluations);

  return {
    instructor: median(evaluations.map((evaluation) => evaluation.instructor)),
    course: median(evaluations.map((evaluation) => evaluation.course)),
    sectionCount: evaluations.length,
  };
}

// Each professor counts once, however many ratings they have.
export function courseRmp(teachers: Teacher[]): CourseRmp {
  const onRmp = teachers
    .map((teacher) => teacher.professor.rmp)
    .filter((rmp) => rmp.profiles.length > 0);
  // A professor whose profile has reviews but no ratings has null for a number, and is left out
  // of it.
  const hasNumber = (value: number | null) => value !== null;
  const ratings = onRmp.map((rmp) => rmp.rating).filter(hasNumber);
  const difficulties = onRmp.map((rmp) => rmp.difficulty).filter(hasNumber);
  const wouldTakeAgainPercents = onRmp.map((rmp) => rmp.wouldTakeAgainPercent).filter(hasNumber);

  return {
    rating: median(ratings),
    difficulty: median(difficulties),
    wouldTakeAgainPercent: median(wouldTakeAgainPercents),
    professorCount: onRmp.length,
  };
}
