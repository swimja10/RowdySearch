import { readFileSync, statSync } from "node:fs";
import path from "node:path";
import { readProfessors, semesterRank, type Professor, type RawData } from "./shared.ts";

// The build runs from site/, so the data file is one folder up. (process.cwd() is the folder a
// command was run from. This file's own folder won't do: the build bundles this code and runs it
// from another.)
const DATA_FILE = path.resolve(process.cwd(), "../data/professors.json");

// What the home, about and data pages say about the whole data set.
type Totals = {
  professors: number;
  courses: number;
  sections: number;
  gradedSections: number;
  gradesCounted: number; // every letter grade and withdrawal in every section
  gradedSemesters: string[]; // oldest first
  newestSemester: string; // the newest one with anything at all (a syllabus or an evaluation)
};

// How many sections one professor has taught of one course. readProfessors() adds a semester's
// sections into one offering, so their number is lost there. It is counted here, from the file.
export type SectionCount = {
  sections: number;
  graded: number; // the ones with grades released
};

type SiteData = {
  raw: RawData; // the file as it is, for the pieces of it Analytical Mode downloads
  professors: Record<string, Professor>;
  totals: Totals;
  sectionCounts: Map<string, SectionCount>; // by classKey()
};

let loaded: SiteData | undefined;

// Reads data/professors.json once per build, however many pages ask for it.
export function loadData(): SiteData {
  if (loaded === undefined) {
    const raw: RawData = JSON.parse(readFileSync(DATA_FILE, "utf8"));
    const professors = readProfessors(raw);
    const { sectionCounts, totals } = countSections(raw);
    loaded = { raw, professors, sectionCounts, totals };
  }
  return loaded;
}

// The day the data was built, as "2026-11-17": when data/professors.json was last written (on a
// fresh copy of the repository, the day it was copied). The sitemap dates its pages with it.
export function dataDate(): string {
  const lastWritten = statSync(DATA_FILE).mtime;
  // "2026-11-17T08:30:00.000Z": the first 10 letters are the day.
  return lastWritten.toISOString().slice(0, 10);
}

// One professor's course, as a key: "Sean Beatty|MAT 1213".
export function classKey(professorName: string, courseCode: string): string {
  return `${professorName}|${courseCode}`;
}

export function addSectionCounts(counts: SectionCount[]): SectionCount {
  const total: SectionCount = { sections: 0, graded: 0 };
  for (const count of counts) {
    total.sections += count.sections;
    total.graded += count.graded;
  }
  return total;
}

// Goes through every section in the file once. The file's shape is: professor's name -> course
// code -> semester -> the list of sections they taught then.
function countSections(raw: RawData): { sectionCounts: Map<string, SectionCount>; totals: Totals } {
  const sectionCounts = new Map<string, SectionCount>();
  const courses = new Set<string>();
  const gradedSemesters = new Set<string>();
  const allSemesters = new Set<string>();
  let sections = 0;
  let gradedSections = 0;
  let gradesCounted = 0;

  for (const [name, professor] of Object.entries(raw)) {
    for (const [code, course] of Object.entries(professor.courses)) {
      courses.add(code);
      const count: SectionCount = { sections: 0, graded: 0 };
      sectionCounts.set(classKey(name, code), count);

      for (const [semester, semesterSections] of Object.entries(course.semesters)) {
        allSemesters.add(semester);
        for (const section of semesterSections) {
          sections++;
          count.sections++;
          // A section's grades are { A: 12, "B+": 9, W: 1 }, or null when they aren't released yet.
          // "x ?? y" is x, or y when x is null or undefined. ("?? 0" below is only for TypeScript.)
          const grades = Object.values(section.grades ?? {});
          if (grades.length === 0) continue;
          gradedSections++;
          count.graded++;
          gradedSemesters.add(semester);
          for (const students of grades) gradesCounted += students ?? 0;
        }
      }
    }
  }

  const oldestFirst = (semesters: Set<string>) =>
    [...semesters].sort((first, second) => semesterRank(first) - semesterRank(second));

  return {
    sectionCounts,
    totals: {
      professors: Object.keys(raw).length,
      courses: courses.size,
      sections,
      gradedSections,
      gradesCounted,
      gradedSemesters: oldestFirst(gradedSemesters),
      // The last one. "!" tells TypeScript there is one.
      newestSemester: oldestFirst(allSemesters).at(-1)!,
    },
  };
}
