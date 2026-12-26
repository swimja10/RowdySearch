// The words Analytical Mode uses:
//   ComparedItem     a professor, a whole course, or one professor's class (see page.ts)
//   Series      a ComparedItem plus its chart color. "Series" is the charting word for one line
//               or one set of bars.
//   SeriesData  a Series with its grades and ratings worked out, ready to draw
//   Teacher     one professor plus their own record of one course (see courses.ts)
//   Bluebook    UTSA's end-of-semester course evaluations: an instructor score and a course
//               score, each out of 5
//   RMP         Rate My Professors
import type { GradeData } from "../hooks/useGradeData.ts";
import type { ComparedItem } from "../page.ts";
import {
  averageBluebook,
  courseRmp,
  gradesOf,
  medianBluebook,
  teachersOf,
  type Bluebook,
} from "./courses.ts";
import type { GradeCounts } from "./grades.ts";
import { averageGpa } from "./statistics.ts";
import { offeringsForItem, itemKey, itemLabel } from "./comparedItems.ts";

// Chart colors, checked with a colorblind-safety palette validator against the sidebar's
// dark background. Neighbors in this order are easy to tell apart, so keep the order.
export const SERIES_COLORS = [
  "#3987e5",
  "#d95926",
  "#199e70",
  "#c98500",
  "#d55181",
  "#008300",
  "#9085e9",
  "#e66767",
];
export const MAX_SERIES = SERIES_COLORS.length; // every series needs a color of its own

export type Series = {
  item: ComparedItem;
  color: string; // it keeps this color for as long as it's on the charts
};

export type SeriesData = {
  item: ComparedItem;
  key: string;
  label: string;
  color: string;
  grades: GradeCounts;
  bluebook: Bluebook;
  professorName: string | null; // null for a whole course
  // From RMP. For a whole course, the median professor's (as on its course page).
  rating: number | null;
  courseGpa: number | null; // for one professor's class: the whole course's average GPA
};

// Gives the items the chart colors in order. Callers never pass more than MAX_SERIES items.
export function seriesFor(items: ComparedItem[]): Series[] {
  return items.map((item, index) => ({ item, color: SERIES_COLORS[index] }));
}

export function isAdded(seriesList: Series[], item: ComparedItem): boolean {
  return seriesList.some((series) => itemKey(series.item) === itemKey(item));
}

// Adds an item in the first unused color, unless it's already there or all 8 colors are taken.
export function withItemAdded(seriesList: Series[], item: ComparedItem): Series[] {
  const unusedColor = SERIES_COLORS.find(
    (color) => !seriesList.some((series) => series.color === color),
  );
  if (isAdded(seriesList, item) || unusedColor === undefined) return seriesList;

  return [...seriesList, { item, color: unusedColor }];
}

// Works out one series' grades and ratings: a Series goes in, its SeriesData comes out.
export function describeSeries({ item, color }: Series, gradeData: GradeData): SeriesData {
  const offerings = offeringsForItem(item, gradeData);
  const basics = {
    item,
    key: itemKey(item),
    label: itemLabel(item),
    color,
    grades: gradesOf(offerings),
  };

  // A whole course uses the same medians as its course page, so the two never disagree.
  if (item.type === "course") {
    const teachers = teachersOf(item.courseCode, gradeData.professors, gradeData.searchIndex);
    return {
      ...basics,
      bluebook: medianBluebook(teachers),
      professorName: null,
      rating: courseRmp(teachers).rating,
      courseGpa: null,
    };
  }

  // A professor, or one professor's class: the average of their sections, and their own RMP rating.
  const professor = gradeData.professors[item.professorName];
  return {
    ...basics,
    bluebook: averageBluebook(offerings),
    professorName: item.professorName,
    rating: professor.rmp.rating,
    courseGpa: item.type === "class" ? wholeCourseGpa(item.courseCode, gradeData) : null,
  };
}

function wholeCourseGpa(courseCode: string, gradeData: GradeData): number | null {
  const courseOfferings = offeringsForItem({ type: "course", courseCode }, gradeData);
  return averageGpa(gradesOf(courseOfferings));
}
