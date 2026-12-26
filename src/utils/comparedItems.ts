// A ComparedItem is one thing Analytical Mode can compare. It has one of three shapes (see
// page.ts):
//   { type: "professor", professorName }           everything that professor has taught
//   { type: "course", courseCode }                 a whole course, with every professor
//   { type: "class", professorName, courseCode }   one professor's class: that professor
//                                                  teaching that course
import type { GradeData } from "../hooks/useGradeData.ts";
import type { Page, ComparedItem } from "../page.ts";
import { allOfferings, findCourse, gradesOf, teachersOf, type Teacher } from "./courses.ts";
import type { ClassOffering } from "./gradeData.ts";
import { countStudents } from "./grades.ts";

// How many of a course's professors to compare when analytical mode opens on that course.
const PROFESSORS_TO_START_WITH = 3;

export function itemLabel(item: ComparedItem): string {
  switch (item.type) {
    case "professor":
      return `${item.professorName} (All Classes)`;
    case "course":
      return `${item.courseCode} (Every Professor)`;
    case "class":
      return `${item.professorName} · ${item.courseCode}`;

    // `satisfies never` makes TypeScript complain here if a new type is added with no case above.
    default:
      throw new Error(`Invalid item: ${item satisfies never}`);
  }
}

// The same text for the same item, so it can be a React key or checked for duplicates.
// For example: {"type":"course","courseCode":"MAT 1213"}
// Write a ComparedItem's fields in the order shown at the top of this file, or one item gets two
// different texts.
export function itemKey(item: ComparedItem): string {
  return JSON.stringify(item);
}

// The professor an item is about, or null for a whole course. (The website's compare page uses it.)
export function professorNameOf(item: ComparedItem): string | null {
  return item.type === "course" ? null : item.professorName;
}

// Every semester of every class an item covers, for working out its grades and Bluebook ratings.
export function offeringsForItem(
  item: ComparedItem,
  { professors, searchIndex }: GradeData,
): ClassOffering[] {
  switch (item.type) {
    case "professor":
      return allOfferings(professors[item.professorName]);
    case "course": {
      // Each teacher's semesters of this course, joined into one list.
      const teachers = teachersOf(item.courseCode, professors, searchIndex);
      return teachers.flatMap((teacher) => teacher.course.offerings);
    }
    case "class":
      // An empty list if that professor never taught the course.
      return findCourse(professors[item.professorName], item.courseCode)?.offerings ?? [];

    default:
      throw new Error(`Invalid item: ${item satisfies never}`);
  }
}

// What analytical mode compares first, based on the page it was opened from.
//   class page     -> that class, the whole course, and the professor (all of their classes)
//   professor page -> that professor
//   course page    -> the whole course and the professors who taught it most recently
//                     (skipping ones who are new to it and have no grades to compare yet)
export function itemsToStartWith(
  page: Page,
  { professors, searchIndex }: GradeData,
): ComparedItem[] {
  switch (page.type) {
    case "search":
      return [];
    case "professor":
      return [page]; // a professor page is already a ComparedItem
    case "class":
      return [
        page,
        { type: "course", courseCode: page.courseCode },
        { type: "professor", professorName: page.professorName },
      ];
    case "course": {
      // teachersOf lists whoever taught the course most recently first.
      const teachers = teachersOf(page.courseCode, professors, searchIndex)
        .filter(hasGrades)
        .slice(0, PROFESSORS_TO_START_WITH);
      const classes: ComparedItem[] = teachers.map((teacher) => ({
        type: "class",
        professorName: teacher.professor.name,
        courseCode: page.courseCode,
      }));
      return [page, ...classes];
    }

    default:
      throw new Error(`Invalid page: ${page satisfies never}`);
  }
}

// False for someone who is new to the course: none of their grades are out yet.
function hasGrades(teacher: Teacher): boolean {
  return countStudents(gradesOf(teacher.course.offerings)) > 0;
}
