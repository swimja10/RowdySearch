// What data/professors.json looks like (the Raw types), the easier shape every page uses
// (Professor), and readProfessors, which turns the first into the second.
//
// The project's words, with Sean Beatty's Calculus I as the example:
//   course    MAT 1213, whoever teaches it
//   class     one professor's version of a course: Sean Beatty's MAT 1213 (the Course type below)
//   semester  "Fall 2025"
//   section   one of the times a class is taught in a semester, with its own students: section 002
//   offering  one semester of a class, with all of its sections put together (ClassOffering below)
//   teacher   a professor paired with their class in one course (Teacher in courses.ts)
//   Bluebook  UTSA's end-of-semester course evaluations: the instructor and the course, each
//             out of 5
//   RMP       Rate My Professors, the website where students rate and review professors
import { GRADES, addGrades, emptyGradeCounts, type Grade, type GradeCounts } from "./grades.ts";
import { rmpLink, syllabusLink } from "./links.ts";
import { semesterRank } from "./semesters.ts";
import { average } from "./statistics.ts";

// data/professors.json, exactly as combine_data.py writes it: each professor's name -> that
// professor.
export type RawData = Record<string, RawProfessor>;

type RawProfessor = {
  // UTSA's, from their newest semester with grades. Missing or null when they have no grades yet.
  department?: string | null;
  courses: Record<string, RawCourse>; // "MAT 1213" -> that course
  rmp: RawRmpProfile[]; // usually one, none when they aren't on RMP, two when RMP has a duplicate
};

type RawCourse = {
  courseName: string; // its name in the newest semester they taught it
  semesters: Record<string, RawSection[]>; // "Fall 2025" -> the sections they taught that semester
};

type RawSection = {
  section: string; // "002"
  title: string; // what this section was listed as: an older name, or its topic in a topics course
  syllabusCode: string | null; // "43hmyyjz5": the end of its Simple Syllabus link (syllabusLink)
  // { "A": 12, "B+": 3 }: grades nobody got are left out. null when the section has no grades yet.
  grades: Partial<Record<Grade, number>> | null;
  instructorEvaluation: number | null; // Bluebook, out of 5
  courseEvaluation: number | null; // Bluebook, out of 5
};

type RawRmpProfile = {
  rmpId: number;
  department: string;
  avgRating: number | null; // null when the profile has reviews but no ratings
  avgDifficulty: number | null;
  wouldTakeAgainPercent: number | null;
  recentReviews: Review[];
};

export type Professor = {
  name: string;
  // UTSA's, or Rate My Professors' when they have no grades yet; null with neither
  department: string | null;
  rmp: Rmp;
  courses: Course[]; // the course they taught most recently first
};

// One professor's MAT 1213. Careful: in the project's words above this is a class, not a course.
export type Course = {
  code: string;
  title: string; // its name the last time this professor taught it
  // Every semester they taught it. Never empty, and the newest semester is first, so offerings[0]
  // is the last time they taught it. The pages and the search count on both.
  offerings: ClassOffering[];
};

export type ClassOffering = {
  semester: string;
  titles: string[]; // what its sections were listed as, usually just the course's name
  syllabi: Syllabus[];
  evaluations: Evaluation[]; // one for each section Bluebook has results for
  grades: GradeCounts; // every section's grades added up
};

export type Syllabus = { section: string; link: string };

// One section's Bluebook results. Each is out of 5.
type Evaluation = { instructor: number; course: number };

export type Rmp = {
  rating: number | null;
  difficulty: number | null;
  wouldTakeAgainPercent: number | null;
  profiles: RmpProfile[];
  reviews: Review[];
};

export type RmpProfile = { department: string; link: string };

export type Review = {
  course: string; // the way RMP writes it, like "MAT1213"
  comment: string;
};

// The file is made from data pulled from other websites, so the Raw types above are what we
// expect, not a promise. A professor or course with broken data is left out, and the rest still
// load. Broken data shows up as an ordinary error (reading a field of something that's missing),
// and the two try/catch below catch it.
export function readProfessors(rawData: RawData): Record<string, Professor> {
  if (typeof rawData !== "object" || rawData === null) {
    throw new Error(
      "The professors file should hold each professor under their name, and it doesn't",
    );
  }

  const professors: Record<string, Professor> = {};
  const skipped: string[] = [];
  for (const [name, rawProfessor] of Object.entries(rawData)) {
    try {
      professors[name] = readProfessor(name, rawProfessor);
    } catch {
      skipped.push(name);
    }
  }
  if (skipped.length > 0) {
    console.warn(`RowdySearch: left out ${skipped.length} professors with broken data:`, skipped);
  }
  return professors;
}

function readProfessor(name: string, rawProfessor: RawProfessor): Professor {
  const courses: Course[] = [];
  for (const [code, rawCourse] of Object.entries(rawProfessor.courses)) {
    try {
      const course = readCourse(code, rawCourse);
      // Every page assumes a course was taught at least once.
      if (course.offerings.length > 0) courses.push(course);
    } catch {
      console.warn(`RowdySearch: left out ${name}'s ${code}, its data is broken.`);
    }
  }
  if (courses.length === 0) throw new Error(`${name} has no courses`);

  const rmpProfiles = Array.isArray(rawProfessor.rmp) ? rawProfessor.rmp : [];
  const utsaDepartment = readDepartment(rawProfessor.department);
  // "?." gives undefined when there is no first profile, and "??" swaps undefined or null for
  // what's on its right.
  const rmpDepartment = rmpProfiles[0]?.department ?? null;
  return {
    name,
    department: utsaDepartment ?? rmpDepartment,
    rmp: readRmp(rmpProfiles),
    courses: courses.sort((first, second) => lastTaughtRank(second) - lastTaughtRank(first)),
  };
}

function readDepartment(department: unknown): string | null {
  return typeof department === "string" && department !== "" ? department : null;
}

function readCourse(code: string, rawCourse: RawCourse): Course {
  const semesters = Object.entries(rawCourse.semesters);
  const offerings = semesters.map(([semester, sections]) => readOffering(semester, sections));

  return {
    code,
    title: rawCourse.courseName,
    offerings: offerings.sort((first, second) => {
      return semesterRank(second.semester) - semesterRank(first.semester);
    }),
  };
}

// The semester a professor last taught the course, as a number (see semesterRank).
export function lastTaughtRank(course: Course): number {
  return semesterRank(course.offerings[0].semester);
}

function readOffering(semester: string, sections: RawSection[]): ClassOffering {
  return {
    semester,
    titles: [...new Set(sections.map((section) => section.title))], // each title once
    // Each section gives a list of one or none, and flatMap joins those lists into one.
    syllabi: sections.flatMap(readSyllabus),
    evaluations: sections.flatMap(readEvaluation),
    grades: addGrades(sections.map(readGradeCounts)),
  };
}

function readSyllabus({ section, syllabusCode }: RawSection): Syllabus[] {
  return syllabusCode === null ? [] : [{ section, link: syllabusLink(syllabusCode) }];
}

function readEvaluation({ instructorEvaluation, courseEvaluation }: RawSection): Evaluation[] {
  if (typeof instructorEvaluation !== "number" || typeof courseEvaluation !== "number") return [];
  return [{ instructor: instructorEvaluation, course: courseEvaluation }];
}

// Sections that only have a syllabus (no grades yet) count as zero students.
function readGradeCounts(section: RawSection): GradeCounts {
  const counts = emptyGradeCounts();
  for (const grade of GRADES) {
    const count = section.grades?.[grade];
    counts[grade] = typeof count === "number" ? count : 0;
  }
  return counts;
}

// A professor with two RMP profiles gets both profiles' reviews and the average of their numbers.
// RMP doesn't say how many ratings each profile has, so they count the same.
// A profile with only reviews has no numbers, so it's left out of the averages (not counted as 0).
function readRmp(profiles: RawRmpProfile[]): Rmp {
  const isNumber = (value: number | null) => typeof value === "number";
  const ratings = profiles.map((profile) => profile.avgRating).filter(isNumber);
  const difficulties = profiles.map((profile) => profile.avgDifficulty).filter(isNumber);
  const wouldTakeAgainPercents = profiles
    .map((profile) => profile.wouldTakeAgainPercent)
    .filter(isNumber);

  return {
    rating: average(ratings),
    difficulty: average(difficulties),
    wouldTakeAgainPercent: average(wouldTakeAgainPercents),
    profiles: profiles.map((profile) => ({
      department: profile.department,
      link: rmpLink(profile.rmpId),
    })),
    reviews: profiles.flatMap((profile) => {
      return Array.isArray(profile.recentReviews) ? profile.recentReviews : [];
    }),
  };
}
