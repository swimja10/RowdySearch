// UTSA's grades, how many students got each (GradeCounts), the median grade and the grade chart's
// bars.

// Letter grades from best to worst. The median walks down this list.
// "as const" keeps the exact strings, so the types below can mean "one of these grades", not any
// string.
export const LETTER_GRADES = [
  "A+",
  "A",
  "A-",
  "B+",
  "B",
  "B-",
  "C+",
  "C",
  "C-",
  "D+",
  "D",
  "D-",
  "F",
] as const;
// Every grade in UTSA's grade spreadsheets. W is a withdrawal; IN, IW and IF are incompletes.
export const GRADES = [...LETTER_GRADES, "W", "IN", "IW", "IF"] as const;

// (typeof LIST)[number] is the type of any one item of LIST.
export type LetterGrade = (typeof LETTER_GRADES)[number]; // "A+" | "A" | ... | "F"
export type Grade = (typeof GRADES)[number]; // a letter grade, or "W" | "IN" | "IW" | "IF"
export type GradeCounts = Record<Grade, number>; // how many students got each grade

// Everyone who finished with a letter grade, plus everyone who withdrew. What each number counts:
//   a percent of students    these students, in the sidebar and Analytical Mode alike
//   the median grade, GPA    letter grades only
//   incompletes              counted in none of them
export const FINISHED_OR_WITHDREW: Grade[] = [...LETTER_GRADES, "W"];

// The bars of the grade chart (GradeBars).
const GRADE_GROUPS: { label: string; grades: Grade[] }[] = [
  { label: "A", grades: ["A+", "A", "A-"] },
  { label: "B", grades: ["B+", "B", "B-"] },
  { label: "C", grades: ["C+", "C", "C-"] },
  { label: "D", grades: ["D+", "D", "D-"] },
  { label: "F", grades: ["F"] },
  { label: "W", grades: ["W"] },
];

export function emptyGradeCounts(): GradeCounts {
  const counts = {} as GradeCounts; // every grade is filled in below
  for (const grade of GRADES) counts[grade] = 0;
  return counts;
}

export function addGrades(gradeCountsList: GradeCounts[]): GradeCounts {
  const total = emptyGradeCounts();
  for (const counts of gradeCountsList) {
    for (const grade of GRADES) total[grade] += counts[grade];
  }
  return total;
}

// The letter grade the middle student got, or null when nobody has a letter grade yet. With an even
// number of students it's the better of the two middle grades: of 6 students, the 3rd from the top.
export function medianGrade(counts: GradeCounts): LetterGrade | null {
  const middleStudent = Math.ceil(countStudents(counts, LETTER_GRADES) / 2);
  if (middleStudent === 0) return null;

  let studentsCounted = 0;
  for (const grade of LETTER_GRADES) {
    studentsCounted += counts[grade];
    if (studentsCounted >= middleStudent) return grade;
  }
  return null;
}

// The percent of students in each bar of the grade chart: A, B, C, D, F and W. With no students yet
// every bar is 0, where percentWhoGot in statistics.ts (the same percent, for any grades) is null.
export function gradeShares(counts: GradeCounts) {
  const total = countStudents(counts, FINISHED_OR_WITHDREW);

  return GRADE_GROUPS.map((group) => ({
    label: group.label,
    percent: total === 0 ? 0 : (countStudents(counts, group.grades) / total) * 100,
  }));
}

// How many students got one of `grades`. Left out, that's every grade, incompletes too.
// "readonly" lets the "as const" lists at the top be passed in.
export function countStudents(counts: GradeCounts, grades: readonly Grade[] = GRADES) {
  let students = 0;
  for (const grade of grades) students += counts[grade];
  return students;
}
