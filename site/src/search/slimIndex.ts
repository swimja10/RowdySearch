import { gradesOf } from "../../../src/utils/courses.ts";
import { lastTaughtRank, type Course, type Professor } from "../../../src/utils/gradeData.ts";
import { countStudents, emptyGradeCounts } from "../../../src/utils/grades.ts";
import { defaultSlug } from "./urls.ts";

// The search-only copy of the data. The extension loads all of data/professors.json (11 MB) to
// search it. The site's search loads this instead: only what the search engine reads, which is
// under a tenth of the size. The engine itself is the extension's, unchanged.
//
// It keeps the professors, their courses, and each course's titles in exactly the order the full
// data has them. The engine breaks ties by that order, so keeping it is what makes a search here
// give the same results, in the same order, as the same search in the extension.

// Add 1 whenever the shapes below change. Code and an index from different builds shouldn't meet,
// but if they ever do, expandSlimIndex() fails cleanly instead of searching data it misreads.
const SLIM_INDEX_VERSION = 2;

// One course a professor has taught. Arrays instead of named fields keep the file small.
// These are tuples: arrays with a fixed order. The names only label each position.
// For example: ["MAT 1213", 20263, 412, ["Calculus I"]]
type SlimCourse = [
  code: string, // "MAT 1213"
  lastTaught: number, // the newest semester's rank: 20263 is Fall 2026
  students: number, // everyone who has taken it with them, for choosing between courses
  titles: string[], // every title its sections have had, in the order the full data has them
  // the course's name (its title the last time they taught it), when that isn't titles[0]
  title?: string,
];

type SlimProfessor = [
  name: string,
  courses: SlimCourse[],
  department: string | null, // shown in the results, not searched
  slug?: string, // their address, when it isn't the one their name makes by itself
];

export type SlimIndex = {
  version: number;
  professors: SlimProfessor[];
};

export function buildSlimIndex(
  professors: Record<string, Professor>,
  slugOf: (professorName: string) => string,
): SlimIndex {
  return {
    version: SLIM_INDEX_VERSION,
    professors: Object.values(professors).map((professor) => {
      const slim: SlimProfessor = [
        professor.name,
        professor.courses.map(slimCourse),
        professor.department,
      ];
      const slug = slugOf(professor.name);
      if (slug !== defaultSlug(professor.name)) slim.push(slug);
      return slim;
    }),
  };
}

function slimCourse(course: Course): SlimCourse {
  const titlesOfAllSemesters = course.offerings.flatMap((offering) => offering.titles);
  // Each title once, in the order it first appears (a Set keeps the order things were added in).
  const titles = [...new Set(titlesOfAllSemesters)];
  const slim: SlimCourse = [
    course.code,
    lastTaughtRank(course),
    countStudents(gradesOf(course.offerings)),
    titles,
  ];
  if (titles[0] !== course.title) slim.push(course.title);
  return slim;
}

type ExpandedIndex = {
  professors: Record<string, Professor>; // in the shape the engine reads, with only what it reads
  slugs: Map<string, string>; // professor's name -> their address
};

// Turns the slim index back into professors the extension's search engine can read.
export function expandSlimIndex(slim: SlimIndex): ExpandedIndex {
  // `slim` is whatever JSON was downloaded, so it's checked before it's trusted to be an index.
  if (slim?.version !== SLIM_INDEX_VERSION || !Array.isArray(slim.professors)) {
    throw new Error("The search index isn't in the shape this version of the site expects.");
  }

  const professors: Record<string, Professor> = {};
  const slugs = new Map<string, string>();
  for (const [name, courses, department, slug] of slim.professors) {
    slugs.set(name, slug ?? defaultSlug(name));
    professors[name] = {
      name,
      department,
      // The engine doesn't read the ratings, so they're left empty.
      rmp: {
        rating: null,
        difficulty: null,
        wouldTakeAgainPercent: null,
        profiles: [],
        reviews: [],
      },
      courses: courses.map(standInCourse),
    };
  }
  return { professors, slugs };
}

// The opposite of slimCourse(). The course gets one stand-in semester holding its last semester,
// all of its titles, and its student count, which is everything the engine looks at.
function standInCourse([code, lastTaught, students, titles, title]: SlimCourse): Course {
  return {
    code,
    title: title ?? titles[0],
    offerings: [
      {
        semester: semesterOf(lastTaught),
        titles,
        syllabi: [],
        evaluations: [],
        // The engine only counts students, so they're all filed under A. These grades must
        // never be shown: Analytical Mode swaps the real ones in first (compare/store.ts).
        grades: { ...emptyGradeCounts(), A: students },
      },
    ],
  };
}

// A semester's rank is its year times 10, plus 1 for Spring, 2 for Summer, or 3 for Fall
// (src/utils/semesters.ts). There is no season 0.
const SEASONS = ["", "Spring", "Summer", "Fall"];

// 20263 -> "Fall 2026", the opposite of semesterRank().
export function semesterOf(rank: number): string {
  return `${SEASONS[rank % 10]} ${Math.floor(rank / 10)}`;
}
