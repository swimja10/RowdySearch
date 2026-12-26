// The number work: averages, medians, GPA, percents and chart values. (The median letter grade is
// in grades.ts.)
import {
  FINISHED_OR_WITHDREW,
  LETTER_GRADES,
  countStudents,
  type Grade,
  type GradeCounts,
  type LetterGrade,
} from "./grades.ts";

// Grades from worst to best: the order analytical mode's charts use along the bottom.
export const GRADES_WORST_FIRST: LetterGrade[] = [...LETTER_GRADES].reverse();

// The groups of grades that analytical mode's table and the website show a percent for
// (percentWhoGot).
export const A_GRADES: Grade[] = ["A+", "A", "A-"];
export const D_AND_F_GRADES: Grade[] = ["D+", "D", "D-", "F"];
export const WITHDREW: Grade[] = ["W"];

// UTSA's grade points for each letter grade.
const GRADE_POINTS: Record<LetterGrade, number> = {
  "A+": 4,
  A: 4,
  "A-": 3.67,
  "B+": 3.33,
  B: 3,
  "B-": 2.67,
  "C+": 2.33,
  C: 2,
  "C-": 1.67,
  "D+": 1.33,
  D: 1,
  "D-": 0.67,
  F: 0,
};

type DistributionOptions = {
  inPercent: boolean; // percent of students instead of number of students
  atOrAbove: boolean; // students who got that grade or better, instead of exactly that grade
};

// The plain average of some numbers, or null when there aren't any.
export function average(values: number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

// The middle value of some numbers (halfway between the two middle ones when there's an even
// count), or null when there aren't any. Unlike the average, one unusual value can't pull it far.
export function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((first, second) => first - second);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

// Average grade points of everyone who got a letter grade, or null when nobody has yet.
export function averageGpa(counts: GradeCounts): number | null {
  const students = countStudents(counts, LETTER_GRADES);
  if (students === 0) return null;

  let totalPoints = 0;
  for (const grade of LETTER_GRADES) totalPoints += counts[grade] * GRADE_POINTS[grade];
  return totalPoints / students;
}

// Percent of students who got one of `grades`, out of everyone who got a grade or withdrew.
export function percentWhoGot(counts: GradeCounts, grades: Grade[]): number | null {
  const students = countStudents(counts, FINISHED_OR_WITHDREW);
  if (students === 0) return null;

  return (countStudents(counts, grades) / students) * 100;
}

// How far `value` is above (positive) or below (negative) `baseline`, in percent.
// For example, a 2.95 GPA against a course's 2.57 average is about 15% higher.
// `baseline` must not be 0: dividing by 0 gives Infinity or NaN, not an error.
export function percentDifference(value: number, baseline: number): number {
  return ((value - baseline) / baseline) * 100;
}

// F is 1 and A+ is 13, so a letter grade can be drawn as the height of a bar.
export function gradePosition(grade: LetterGrade): number {
  return GRADES_WORST_FIRST.indexOf(grade) + 1;
}

// One value per grade from F to A+, for the grade distribution chart.
export function gradeDistribution(
  counts: GradeCounts,
  { inPercent, atOrAbove }: DistributionOptions,
): number[] {
  const studentsPerGrade = GRADES_WORST_FIRST.map((grade) => counts[grade]);
  const values = atOrAbove ? countAtOrAbove(studentsPerGrade) : studentsPerGrade;
  if (!inPercent) return values;

  // Out of everyone including those who withdrew, like every other percent. So when students
  // withdrew, the bars add up to less than 100%. With no students it's 0, not null: a chart needs
  // a number.
  const totalStudents = countStudents(counts, FINISHED_OR_WITHDREW);
  return values.map((value) => (totalStudents === 0 ? 0 : (value / totalStudents) * 100));
}

// For each grade, how many students got that grade or a better one: [2, 3, 5] -> [10, 8, 5].
function countAtOrAbove(studentsWorstFirst: number[]): number[] {
  const runningTotals: number[] = [];
  let studentsSoFar = 0;
  // From the best grade (the end of the list) back to the worst, adding up along the way.
  for (let position = studentsWorstFirst.length - 1; position >= 0; position--) {
    studentsSoFar += studentsWorstFirst[position];
    runningTotals[position] = studentsSoFar;
  }
  return runningTotals;
}
