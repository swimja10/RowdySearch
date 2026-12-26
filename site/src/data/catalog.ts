import { buildSearchIndex, type SearchIndex } from "../../../src/searcher.ts";
import { subjectOf } from "./addresses.ts";
import { addSectionCounts, classKey, loadData, type SectionCount } from "./professors.ts";
import {
  FINISHED_OR_WITHDREW,
  A_GRADES,
  D_AND_F_GRADES,
  WITHDREW,
  averageGpa,
  countStudents,
  courseName,
  gradesOf,
  medianGrade,
  percentWhoGot,
  teachersOf,
  type GradeCounts,
  type LetterGrade,
  type Professor,
  type Teacher,
} from "./shared.ts";

// A course, with everyone who has taught it.
export type CourseEntry = {
  code: string;
  subject: string;
  name: string | null; // null for a topics course, where every professor teaches their own topic
  teachers: Teacher[]; // each is { professor, course }; whoever taught it most recently is first
  grades: GradeCounts; // everyone's grades added up
  median: LetterGrade | null;
  sections: SectionCount; // every professor's sections added up
  lastTaught: string; // "Fall 2026"
};

// A subject like MAT, with its courses and everyone who has taught one of them.
type SubjectEntry = {
  subject: string;
  courses: CourseEntry[]; // by course number
  professors: Professor[]; // by last name
};

type Catalog = {
  searchIndex: SearchIndex; // the extension's; teachersOf(), LookupPage and compare.astro use it
  courses: Map<string, CourseEntry>; // by course code
  subjects: Map<string, SubjectEntry>; // by subject, in alphabetical order
};

let built: Catalog | undefined;

// Works out every course and subject once per build.
export function loadCatalog(): Catalog {
  if (built !== undefined) return built;

  const { professors, sectionCounts } = loadData();
  const searchIndex = buildSearchIndex(professors);

  const courses = new Map<string, CourseEntry>();
  for (const code of courseCodesOf(professors)) {
    // The extension's own function, so a course's page and the sidebar list the same professors
    // in the same order.
    const teachers = teachersOf(code, professors, searchIndex);
    courses.set(code, courseEntryOf(code, teachers, sectionCounts));
  }

  built = { searchIndex, courses, subjects: subjectsOf(courses) };
  return built;
}

function courseCodesOf(professors: Record<string, Professor>): string[] {
  const codes = new Set<string>();
  for (const professor of Object.values(professors)) {
    for (const course of professor.courses) codes.add(course.code);
  }
  return [...codes].sort();
}

function courseEntryOf(
  code: string,
  teachers: Teacher[],
  sectionCounts: Map<string, SectionCount>,
): CourseEntry {
  const everyOffering = teachers.flatMap((teacher) => teacher.course.offerings);
  const grades = gradesOf(everyOffering);

  // The "!" says the count is never missing: loadData() counts every professor's every course.
  const countOfEachTeacher = teachers.map(
    (teacher) => sectionCounts.get(classKey(teacher.professor.name, code))!,
  );

  return {
    code,
    subject: subjectOf(code),
    name: courseName(teachers),
    teachers,
    grades,
    median: medianGrade(grades),
    sections: addSectionCounts(countOfEachTeacher),
    // Teachers are newest first, and so are each teacher's offerings: the first offering of the
    // first teacher is the latest.
    lastTaught: teachers[0].course.offerings[0].semester,
  };
}

// Groups the courses by subject. They arrive in alphabetical order, so the subjects come out in
// alphabetical order and each subject's courses by course number.
function subjectsOf(courses: Map<string, CourseEntry>): Map<string, SubjectEntry> {
  const subjects = new Map<string, SubjectEntry>();
  for (const course of courses.values()) {
    if (!subjects.has(course.subject)) {
      subjects.set(course.subject, { subject: course.subject, courses: [], professors: [] });
    }
    const subject = subjects.get(course.subject)!;
    subject.courses.push(course);
    for (const teacher of course.teachers) {
      // A professor is one object, shared by all their courses, so includes() finds them again.
      if (!subject.professors.includes(teacher.professor)) {
        subject.professors.push(teacher.professor);
      }
    }
  }
  for (const subject of subjects.values()) subject.professors.sort(byLastName);
  return subjects;
}

// "Sean Beatty" sorts under B.
export function lastNameOf(professorName: string): string {
  return professorName.split(" ").at(-1)!;
}

export function byLastName(first: Professor, second: Professor): number {
  const byLast = lastNameOf(first.name).localeCompare(lastNameOf(second.name));
  if (byLast !== 0) return byLast;
  return first.name.localeCompare(second.name);
}

// The numbers shown under the headline ones, each out of everyone with a letter grade or a W.
export type Rates = {
  grades: number; // a count, not a GradeCounts: how many grades the percents are out of
  gpa: number | null;
  aPercent: number | null;
  dAndFPercent: number | null;
  withdrewPercent: number | null;
};

export function ratesOf(grades: GradeCounts): Rates {
  return {
    grades: countStudents(grades, FINISHED_OR_WITHDREW),
    gpa: averageGpa(grades),
    aPercent: percentWhoGot(grades, A_GRADES),
    dAndFPercent: percentWhoGot(grades, D_AND_F_GRADES),
    withdrewPercent: percentWhoGot(grades, WITHDREW),
  };
}
