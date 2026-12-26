import { readFileSync } from "node:fs";
import path from "node:path";
import { subjectUrl } from "./addresses.ts";
import { loadCatalog } from "./catalog.ts";

// Which college and department each subject belongs to, for the header's Subjects menu and the
// Subjects page. UTSA's catalog says it course by course: MAT 1213's "homes" are
// [{ college: "College of Sciences", department: "Department of Mathematics" }].

// professors.json has no colleges in it, so this reads the newer combined file.
const DATA_FILE = path.resolve(process.cwd(), "../data/combined_data.json");

type Home = { college: string; department: string | null };

type CombinedData = {
  // "MAT 1213" -> that course. A few courses have no subject name.
  courses: Record<string, { subject: string | null; homes: Home[] }>;
};

export type CollegeSubject = {
  code: string; // "MAT"
  name: string | null; // "Mathematics", or null for an old code the catalog no longer has
  url: string;
  courses: number;
};

export type Department = {
  name: string; // "Mathematics", without "Department of"
  subjects: CollegeSubject[];
};

export type College = {
  name: string; // "Sciences", without "College of"
  slug: string; // "sciences", its place on the Subjects page: /subjects/#sciences
  departments: Department[]; // in alphabetical order, with OTHER_SUBJECTS last
};

// The group for a subject that belongs to a college but to none of its departments, like MBA.
const OTHER_SUBJECTS = "Other subjects";

// The last college in the list. It holds the subjects of the two that have no departments (the
// Honors College and First Year Experience) and the subjects with no college at all.
const OTHER_COLLEGE = "Honors and other";
const COLLEGES_WITHOUT_DEPARTMENTS = ["Honors College", "First Year Experience"];

let loaded: College[] | undefined;

// Works out the list once per build.
export function loadColleges(): College[] {
  if (loaded !== undefined) return loaded;

  const { courses }: CombinedData = JSON.parse(readFileSync(DATA_FILE, "utf8"));
  const names = new Map<string, string[]>(); // "MAT" -> the subject name of each of its courses
  const homes = new Map<string, Home[]>(); // "MAT" -> the homes of all its courses
  for (const [courseCode, course] of Object.entries(courses)) {
    const code = courseCode.split(" ")[0];
    if (course.subject !== null) names.set(code, [...(names.get(code) ?? []), course.subject]);
    homes.set(code, [...(homes.get(code) ?? []), ...course.homes]);
  }

  // college name -> department name -> its subjects
  const grouped = new Map<string, Map<string, CollegeSubject[]>>();
  for (const { subject: code, courses: subjectCourses } of loadCatalog().subjects.values()) {
    const subject: CollegeSubject = {
      code,
      name: mostCommon(names.get(code) ?? []),
      url: subjectUrl(code),
      courses: subjectCourses.length,
    };
    for (const [college, department] of placesFor(homes.get(code) ?? [])) {
      if (!grouped.has(college)) grouped.set(college, new Map());
      const departments = grouped.get(college)!;
      departments.set(department, [...(departments.get(department) ?? []), subject]);
    }
  }

  loaded = [...grouped].sort(byName(OTHER_COLLEGE)).map(([name, departments]) => ({
    name,
    slug: slugOf(name),
    departments: [...departments]
      .sort(byName(OTHER_SUBJECTS))
      .map(([departmentName, subjects]) => ({ name: departmentName, subjects })),
  }));
  return loaded;
}

// Where a subject is listed: once in each college that teaches it, under the department that has
// the most of its courses there. DA is in both Business and Computing, so it is listed in both.
function placesFor(homes: Home[]): Map<string, string> {
  const counts = new Map<string, Map<string, number>>(); // college -> department -> courses
  for (const home of homes) {
    const isSmall = COLLEGES_WITHOUT_DEPARTMENTS.includes(home.college);
    const college = isSmall ? OTHER_COLLEGE : shortName(home.college);
    const department = isSmall ? home.college : shortName(home.department ?? OTHER_SUBJECTS);
    if (!counts.has(college)) counts.set(college, new Map());
    const departments = counts.get(college)!;
    departments.set(department, (departments.get(department) ?? 0) + 1);
  }

  const places = new Map<string, string>();
  for (const [college, departments] of counts) {
    places.set(college, biggest(departments));
  }
  if (places.size === 0) places.set(OTHER_COLLEGE, OTHER_SUBJECTS);
  return places;
}

// The name with the highest count.
function biggest(counts: Map<string, number>): string {
  return [...counts].sort((first, second) => second[1] - first[1])[0][0];
}

// ISC's courses use two names, "Information Systems" and a longer one. The one more of them use
// wins. Null when there are no names at all.
function mostCommon(names: string[]): string | null {
  if (names.length === 0) return null;
  const counts = new Map<string, number>();
  for (const name of names) counts.set(name, (counts.get(name) ?? 0) + 1);
  return biggest(counts);
}

// "Klesse College of Engineering and Integrated Design" -> "Engineering and Integrated Design"
// "Department of Mathematics" -> "Mathematics"
function shortName(name: string): string {
  return name.replace(/^(.*College (of|for)|Department of) /, "");
}

function slugOf(name: string): string {
  return name.toLowerCase().replaceAll(/[^a-z]+/g, "-");
}

// Sorts [name, ...] pairs by name, with one name always last.
function byName(last: string) {
  return (first: [string, unknown], second: [string, unknown]) => {
    if (first[0] === last) return 1;
    if (second[0] === last) return -1;
    return first[0].localeCompare(second[0]);
  };
}
