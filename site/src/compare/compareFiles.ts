import { createHash } from "node:crypto";
import type { RawData } from "../../../src/utils/gradeData.ts";
import { loadData } from "../data/professors.ts";
import { subjectOf } from "../search/urls.ts";

// The data Analytical Mode downloads. The full data is 11 MB, far too much to send to a phone to
// compare two professors. So it's cut into files by subject (the letters of a course code, like
// MAT): comparing MAT 1213's professors only downloads the file MAT is in.
//
// Each file is a piece of data/professors.json in the same shape (RawData), so store.ts can read
// it with the extension's readProfessors(). It holds only the courses in its subjects. A professor
// who teaches in two subjects is in both files, with their ratings in each.
//
// This runs only while the site is being built (in Node), never in the browser.
// pages/compare-data/[file].json.ts writes the files (Astro makes one for each name it's given in
// place of [file]), and pages/compare.astro hands `fileOfSubject` to CompareApp, which downloads
// them through store.ts.

// About how big a file gets, in characters of JSON before compression: about 50 files in all.
// Subjects share files because Cloudflare's free plan allows 20,000 files and the pages use nearly
// all of them.
const TARGET_SIZE = 300_000;

// The start of a file's SHA-256 hash goes in its name, so the name changes when its contents do.
const FINGERPRINT_LENGTH = 10;

type CompareFile = {
  name: string; // "07.3f9a1c0b7e", the file's name without ".json"
  url: string; // "/compare-data/07.3f9a1c0b7e.json"
  subjects: string[]; // ["MAT", "ME"]
  json: string;
};

type CompareFiles = {
  files: CompareFile[];
  fileOfSubject: Record<string, string>; // "MAT" -> the address of the file it's in
};

// The subjects that share one file, and how big their JSON is so far.
type Pack = {
  subjects: string[];
  size: number;
};

// Made once and kept, since more than one page asks for it during a build.
let built: CompareFiles | undefined;

export function compareFiles(): CompareFiles {
  if (built !== undefined) return built;

  const dataOfSubject = splitBySubject(loadData().raw);
  const packs = packSubjects(dataOfSubject);
  const files = packs.map((pack, place) => makeFile(pack.subjects, place + 1, dataOfSubject));

  const fileOfSubject: Record<string, string> = {};
  for (const file of files) {
    for (const subject of file.subjects) fileOfSubject[subject] = file.url;
  }

  built = { files, fileOfSubject };
  return built;
}

// Every subject's piece of the data: "MAT" -> the professors who teach MAT courses, each with only
// their MAT courses. (In RawData a professor's courses are kept by their code, not in a list.)
function splitBySubject(raw: RawData): Map<string, RawData> {
  const dataOfSubject = new Map<string, RawData>();
  for (const [name, professor] of Object.entries(raw)) {
    for (const [code, course] of Object.entries(professor.courses)) {
      const subject = subjectOf(code);
      if (!dataOfSubject.has(subject)) dataOfSubject.set(subject, {});
      const piece = dataOfSubject.get(subject)!;
      // ??= only sets it when it isn't there yet: the first time this professor is put in the
      // piece.
      piece[name] ??= { department: professor.department, courses: {}, rmp: professor.rmp };
      piece[name].courses[code] = course;
    }
  }
  return dataOfSubject;
}

// Groups the subjects, in alphabetical order, into packs of about TARGET_SIZE. Each pack is a file.
function packSubjects(dataOfSubject: Map<string, RawData>): Pack[] {
  const packs: Pack[] = [];
  for (const subject of [...dataOfSubject.keys()].sort()) {
    const size = JSON.stringify(dataOfSubject.get(subject)).length;
    const current = packs.at(-1); // the newest pack, or undefined before the first one
    // Start a new pack when this subject wouldn't fit in the current one.
    if (current === undefined || current.size + size > TARGET_SIZE) {
      packs.push({ subjects: [subject], size });
    } else {
      current.subjects.push(subject);
      current.size += size;
    }
  }
  return packs;
}

// One file: its subjects' pieces joined together. A professor who teaches two of its subjects is
// in it once, with the courses from both. `number` counts the files from 1, for its name.
function makeFile(
  subjects: string[],
  number: number,
  dataOfSubject: Map<string, RawData>,
): CompareFile {
  const data: RawData = {};
  for (const subject of subjects) {
    for (const [name, professor] of Object.entries(dataOfSubject.get(subject)!)) {
      data[name] ??= { department: professor.department, courses: {}, rmp: professor.rmp };
      Object.assign(data[name].courses, professor.courses);
    }
  }
  const json = JSON.stringify(data);
  const hash = createHash("sha256").update(json).digest("hex");
  const fingerprint = hash.slice(0, FINGERPRINT_LENGTH);
  const name = `${String(number).padStart(2, "0")}.${fingerprint}`;
  return { name, url: `/compare-data/${name}.json`, subjects, json };
}
