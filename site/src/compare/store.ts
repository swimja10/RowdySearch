import type { ComparedItem } from "../../../src/page.ts";
import { buildSearchIndex, type SearchIndex } from "../../../src/searcher.ts";
import { readProfessors, type Professor, type RawData } from "../../../src/utils/gradeData.ts";
import { expandSlimIndex, type SlimIndex } from "../search/slimIndex.ts";
// Not from data/addresses.ts: that file would bring every professor's slug into the browser.
import { subjectOf } from "../search/urls.ts";

// The data behind Analytical Mode on the site. The extension hands its Analytical Mode every
// professor's full record. The site can't send 11 MB to a phone, so it starts with the search's
// slim index, which knows every professor and course but none of their grades, and fills in the
// real records as they're needed: adding a professor or course downloads the file its courses are
// in (see compareFiles.ts) and swaps the real courses in. The extension's own code then reads
// `professors` exactly as it does in the sidebar.

export type CompareStore = {
  professors: Record<string, Professor>; // everyone; a course has its real numbers once it's loaded
  searchIndex: SearchIndex;
  slugOf: (professorName: string) => string;
  nameOfSlug: (slug: string) => string | undefined;
  // A link can name a professor or course that isn't in the data.
  exists: (item: ComparedItem) => boolean;
  isLoaded: (item: ComparedItem) => boolean; // its real numbers are here
  load: (item: ComparedItem) => Promise<void>; // downloads what it needs; fails if a download does
};

// A failed download tries again by itself twice, after 1 and then 3 seconds, before saying so.
// The search box keeps its own waits (search/connection.ts). Nothing needs the two to match.
const RETRY_DELAYS = [1000, 3000];

const wait = (milliseconds: number) => new Promise((resolve) => setTimeout(resolve, milliseconds));

// Downloads a JSON file. <Data> is only the type the caller says the JSON has.
async function download<Data>(url: string): Promise<Data> {
  // No end condition: it stops by returning the JSON, or by throwing once the retries have run out.
  for (let retriesUsed = 0; ; retriesUsed++) {
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`${url} answered ${response.status}`);
      return await response.json();
    } catch (error) {
      const hasRetriesLeft = retriesUsed < RETRY_DELAYS.length;
      if (!hasRetriesLeft) throw error;
      console.warn(
        `RowdySearch: ${url} didn't load, trying again (${retriesUsed + 1} of ${RETRY_DELAYS.length}).`,
        error,
      );
      await wait(RETRY_DELAYS[retriesUsed]);
    }
  }
}

export async function createStore(
  indexUrl: string,
  fileOfSubject: Record<string, string>,
): Promise<CompareStore> {
  // `slugs` is professor's name -> slug. `nameBySlug` is the same list the other way around.
  const { professors, slugs } = expandSlimIndex(await download<SlimIndex>(indexUrl));
  const searchIndex = buildSearchIndex(professors);
  const nameBySlug = new Map<string, string>();
  for (const [name, slug] of slugs) nameBySlug.set(slug, name);

  const courseCodes = new Set<string>();
  for (const professor of Object.values(professors)) {
    for (const course of professor.courses) courseCodes.add(course.code);
  }

  // Each file's download by its address, so none is downloaded twice.
  const downloads = new Map<string, Promise<void>>();
  // The files that have arrived (a promise can't be asked whether it has finished).
  const loaded = new Set<string>();

  // Swaps each professor's stand-in courses for the real ones in a downloaded file.
  // (readProfessors is the extension's: it turns the JSON into Professor objects.) `professors` is
  // changed in place, which React can't see: CompareApp draws again by counting the files that
  // arrive. The search index stays right: it only holds names, codes, titles, and last semesters,
  // as the stand-ins did.
  function fillIn(data: RawData) {
    for (const real of Object.values(readProfessors(data))) {
      const professor = professors[real.name];
      if (professor === undefined) continue;
      professor.rmp = real.rmp;
      professor.department = real.department;
      for (const course of real.courses) {
        const place = professor.courses.findIndex((standIn) => standIn.code === course.code);
        if (place !== -1) professor.courses[place] = course;
      }
    }
  }

  function loadFile(url: string): Promise<void> {
    if (!downloads.has(url)) {
      const arriving = download<RawData>(url).then((data) => {
        fillIn(data);
        loaded.add(url);
      });
      // Forget a download that failed, so trying again downloads it again. This catch is a second
      // listener on the promise: whoever asked for the file still gets the error.
      arriving.catch(() => downloads.delete(url));
      downloads.set(url, arriving);
    }
    return downloads.get(url)!;
  }

  // "MAT 1213" -> the address of the data file MAT's courses are in. A "subject" is the letters
  // of a course code. Every course has a file: the slim index and `fileOfSubject` are made from
  // the same data in the same build.
  const fileOfCourse = (courseCode: string) => fileOfSubject[subjectOf(courseCode)];

  // The data files a ComparedItem's numbers are in. A course or a class needs only its course's
  // file: everyone who teaches the course is in it. A professor needs the file of every course
  // they've taught.
  function filesFor(item: ComparedItem): string[] {
    if (item.type !== "professor") return [fileOfCourse(item.courseCode)];

    const files = professors[item.professorName].courses.map((course) => fileOfCourse(course.code));
    return [...new Set(files)]; // each file once
  }

  function load(item: ComparedItem): Promise<void> {
    const arrivals = filesFor(item).map(loadFile);
    // Promise.all gives back a list. Callers only want to know when everything is here.
    return Promise.all(arrivals).then(() => undefined);
  }

  function exists(item: ComparedItem): boolean {
    if (item.type === "course") return courseCodes.has(item.courseCode);
    const professor = professors[item.professorName];
    if (professor === undefined) return false;
    if (item.type === "professor") return true;
    return professor.courses.some((course) => course.code === item.courseCode);
  }

  return {
    professors,
    searchIndex,
    slugOf: (professorName) => slugs.get(professorName)!,
    nameOfSlug: (slug) => nameBySlug.get(slug),
    exists,
    isLoaded: (item) => filesFor(item).every((url) => loaded.has(url)),
    load,
  };
}
