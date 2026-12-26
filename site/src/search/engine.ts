import type { ComparedItem } from "../../../src/page.ts";
import { buildSearchIndex, search, type Match } from "../../../src/searcher.ts";
import { findCourse } from "../../../src/utils/courses.ts";
import { pageForSearch, withPageFirst } from "../../../src/utils/pageForSearch.ts";
import { expandSlimIndex, type SlimIndex } from "./slimIndex.ts";
import { classPath, coursePath, professorPath } from "./urls.ts";

// The site's search: the extension's search engine (src/searcher.ts) and its rule for where Enter
// goes (src/utils/pageForSearch.ts), run on the slim index. It runs in a background thread
// (worker.ts), or on the page itself where a browser can't start one.

// How many results are drawn. The rest are counted, not shown.
const MAX_RESULTS = 20;
// Searches kept ready to answer again without searching, for when you backspace.
const REMEMBERED_SEARCHES = 60;

// One professor's class in the results.
type SearchResult = {
  professor: string;
  code: string;
  title: string;
  lastTaught: string; // "Fall 2026"
  url: string;
};

// Where pressing Enter goes.
type SearchTarget = {
  label: string; // "Sean Beatty", or "MAT 1213 · Calculus I"
  detail: string; // "Professor · Mathematics · 6 classes"
  url: string;
};

export type SearchResponse = {
  query: string;
  target: SearchTarget | null; // null when nothing matched
  results: SearchResult[]; // the best ones, at most MAX_RESULTS
  total: number; // how many matched in all
  milliseconds: number; // how long the search took
};

export type Engine = {
  search: (query: string) => SearchResponse;
};

export function createEngine(slim: SlimIndex): Engine {
  const { professors, slugs } = expandSlimIndex(slim);
  // The extension's lookup tables, built in memory. Not the slim index.
  const searchIndex = buildSearchIndex(professors);
  const remembered = new Map<string, SearchResponse>();

  // "MAT 1213" -> what each professor who has taught it calls it. There is one title for each
  // professor, so the list's length is how many professors have taught the course.
  const titlesPerCourse = new Map<string, string[]>();
  for (const professor of Object.values(professors)) {
    for (const course of professor.courses) {
      if (!titlesPerCourse.has(course.code)) titlesPerCourse.set(course.code, []);
      titlesPerCourse.get(course.code)!.push(course.title);
    }
  }

  // "MAT 1213 · Calculus I" when most of its professors call it that. A topics course, where each
  // professor has their own title, is only its code.
  function courseLabel(code: string): string {
    // "?? []": an empty list when the map doesn't have the code.
    const titles = titlesPerCourse.get(code) ?? [];
    const timesUsed = new Map<string, number>();
    for (const title of titles) timesUsed.set(title, (timesUsed.get(title) ?? 0) + 1);

    let mostUsedTitle = "";
    let mostUses = 0;
    for (const [title, uses] of timesUsed) {
      if (uses > mostUses) {
        mostUsedTitle = title;
        mostUses = uses;
      }
    }

    const isUsedByMost = mostUses > titles.length / 2;
    return isUsedByMost ? `${code} · ${mostUsedTitle}` : code;
  }

  // count(1, "class", "classes") -> "1 class". count(6, "professor") -> "6 professors".
  function count(number: number, one: string, many = `${one}s`): string {
    const word = number === 1 ? one : many;
    return `${number.toLocaleString("en-US")} ${word}`;
  }

  // `enterPage` is the page Enter opens, as pageForSearch() gives it:
  // { type: "professor", professorName: "Sean Beatty" }, or a class or a course (see src/page.ts).
  // Each "!" tells TypeScript a value is there. It is: pages and matches come from these
  // professors.
  function targetFor(enterPage: ComparedItem): SearchTarget {
    if (enterPage.type === "professor") {
      const professor = professors[enterPage.professorName];
      const classes = count(professor.courses.length, "class", "classes");
      return {
        label: professor.name,
        // A few professors have no department. Theirs is "Professor · 6 classes".
        detail: ["Professor", professor.department, classes].filter(Boolean).join(" · "),
        url: professorPath(slugs.get(professor.name)!),
      };
    }
    if (enterPage.type === "class") {
      const course = findCourse(professors[enterPage.professorName], enterPage.courseCode)!;
      return {
        label: `${course.code} · ${course.title}`,
        detail: `with ${enterPage.professorName}`,
        url: classPath(slugs.get(enterPage.professorName)!, course.code),
      };
    }
    const professorCount = titlesPerCourse.get(enterPage.courseCode)?.length ?? 0;
    return {
      label: courseLabel(enterPage.courseCode),
      detail: `Course · ${count(professorCount, "professor")}`,
      url: coursePath(enterPage.courseCode),
    };
  }

  // `match` is one professor's class the search found:
  // { professor: "Sean Beatty", course: "MAT 1213", score }.
  function resultFor(match: Match): SearchResult {
    const course = findCourse(professors[match.professor], match.course)!;
    return {
      professor: match.professor,
      code: course.code,
      title: course.title,
      lastTaught: course.offerings[0].semester, // offerings are newest first
      url: classPath(slugs.get(match.professor)!, course.code),
    };
  }

  function run(query: string): SearchResponse {
    const started = performance.now();
    const matches = search(searchIndex, query); // every class that matched, best first
    const enterPage = pageForSearch(query, matches, professors); // null when nothing matched
    const bestMatches = withPageFirst(matches, enterPage).slice(0, MAX_RESULTS);

    return {
      query,
      target: enterPage === null ? null : targetFor(enterPage),
      results: bestMatches.map(resultFor),
      total: matches.length,
      milliseconds: performance.now() - started,
    };
  }

  return {
    search(query) {
      const known = remembered.get(query);
      if (known !== undefined) return known;

      const response = run(query);
      remembered.set(query, response);
      if (remembered.size > REMEMBERED_SEARCHES) {
        // A Map lists its keys in the order they were added, so the first key is the oldest search.
        const oldestQuery = remembered.keys().next().value!;
        remembered.delete(oldestQuery);
      }
      return response;
    },
  };
}
