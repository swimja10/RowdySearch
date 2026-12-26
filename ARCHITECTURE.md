# How RowdySearch is put together

This file says what every part of the repository is, how the parts feed each other, and which
commands run them. The README is for people who want to use RowdySearch. This is for whoever
works on it.

## The three parts

RowdySearch is three programs. The pipeline makes the data, and the other two show it.

| Part | Folder | Language | What it makes |
| --- | --- | --- | --- |
| The data pipeline | `pipeline/` | Python | `data/professors.json` and `data/combined_data.json` |
| The browser extension | `src/` | TypeScript, React | `dist/`, which Chrome runs |
| The website, rowdysearch.com | `site/` | Astro, TypeScript | `site/dist/`, which Cloudflare serves |

```
UTSA grade spreadsheets ─┐
Bluebook ────────────────┤
Simple Syllabus ─────────┼─ run_collectors.py ─► data/raw_data/*.json ─ combine_data.py ─► data/professors.json
Rate My Professors ──────┤                                                                    │
UTSA catalog ────────────┤                                              ┌─────────────────────┴──────────┐
UTSA directories ────────┘                                              ▼                                ▼
                                                            the extension reads it            the site reads it
                                                            when the sidebar opens            when it is built
```

The pipeline is run by hand when there is new data. The extension and the site never talk to
UTSA, Bluebook, Simple Syllabus or Rate My Professors themselves. Everything they show comes
from `data/professors.json`. The site's list of subjects by college comes from
`data/combined_data.json`.

## The project's words

These mean the same thing in the Python, the TypeScript, and the pages. The full list is at the
top of `src/utils/gradeData.ts`.

| Word | Meaning | Example |
| --- | --- | --- |
| course | A course, whoever teaches it | MAT 1213 |
| class | One professor's version of a course | Sean Beatty's MAT 1213 |
| semester (term) | One season of one year | Fall 2025 |
| section | One of the times a class is taught in a semester | section 002 |
| offering | One semester of a class, with its sections added together | |
| subject | The letters of a course code | MAT |
| Bluebook | UTSA's end-of-semester evaluations: an instructor score and a course score, out of 5 | |
| RMP | Rate My Professors | |

## The top folder

| Path | What it is |
| --- | --- |
| `pipeline/` | The Python that makes the data |
| `data/` | What the pipeline reads and writes |
| `src/` | The extension's code |
| `dist/` | The built extension. Made by `npm run build`, committed on purpose, never edited by hand |
| `manifest.json` | Tells Chrome what the extension is and which sites it runs on |
| `index.html` | The sidebar's page. The build copies it into `dist/` |
| `public/icons/` | The extension's icons. The build copies them into `dist/icons/` |
| `site/` | The website, with its own `package.json` |
| `tests/` | `pipeline/`, `extension/`, and `site/` tests |
| `tools/` | Small helpers that are run by hand |
| `vite.config.ts`, `tsconfig*.json` | The extension's build settings |
| `.oxlintrc.json`, `.prettierrc.json`, `.prettierignore` | The linter's and the formatter's settings |
| `requirements.txt` | Python packages for the pipeline and the Python tests |
| `.claude/` | Agent files and their reports. On disk only: `.gitignore` leaves it out |

## The data pipeline

Two commands, run from the repository's top folder:

```bash
.venv/bin/python pipeline/run_collectors.py
```

```bash
.venv/bin/python pipeline/combine_data.py
```

| In `pipeline/` | What it is |
| --- | --- |
| `run_collectors.py` | Runs the whole pipeline: every collector, then `combine_data.py` |
| `combine_data.py` | Turns the saved files into the finished ones. Run it by itself when nothing new has to be collected |
| `collectors/` | One file for each source |
| `combine/` | The parts of `combine_data.py`, one job in each file |

### Step 1: the collectors

A collector pulls one source and saves one JSON file in `data/raw_data/`. A function named
`collect_...` pulls and saves. A function named `get_...` only returns. Each collector keeps the
types for its file at the top of its own file. `catalog_types.py` is the one exception, because
two collectors share it.

`run_collectors.py` runs them in this order:

| Order | File in `pipeline/collectors/` | Source | How | Saves |
| --- | --- | --- | --- | --- |
| 1 | `catalog.py` | catalog.utsa.edu, about 120 pages | `requests` and BeautifulSoup | `catalog_data.json` |
| 2 | `professors.py` | The catalog's faculty pages | the same | adds "faculty" to `catalog_data.json` |
| 3 | `directory.py` | The colleges' directories on www.utsa.edu | the same | `directory_data.json` |
| 4 | `grade_distribution.py` | `data/grade_spreadsheets/` | pandas. Nothing online | `grade_distribution_data.json` |
| 5 | `rmp.py` | Rate My Professors | Its GraphQL address, 50 professors a page | `rmp_data.json` |
| 6 | `simple_syllabus.py` | utsa.simplesyllabus.com | Its search address, 4 threads | `simple_syllabus_data.json` |
| 7 | `blue_book.py` | Bluebook | `requests` and BeautifulSoup, 4 workers at once | `bluebook_data.json` |
| 8 | `syllabus_emails.py` | The syllabi listed in `data/syllabi_to_read.json` | the same, one syllabus at a time | `syllabus_emails.json` |

The order matters in two places. `professors.py` adds to the file `catalog.py` saves. Bluebook
is searched one professor at a time, by the names in the grade file.

`syllabus_emails.py` runs after `combine_data.py`, and only when that finds syllabi it needs the
emails from. `combine_data.py` then runs a second time, with the emails.

`common_format.py` holds what the collectors share: `RAW_DIR`, `save()`, and `term_key()`, which
sorts "Fall 2025" after "Summer 2025". `must_find.py` finds a part of a web page, and stops the run
when it isn't there.

The grade spreadsheets come from UTSA through public records requests. They are Excel workbooks
with a `.csv` name, so they are read with `read_excel`.

### What each raw file looks like

| File | Shape |
| --- | --- |
| `grade_distribution_data.json` | "Last, First" → `courses` → course code → `title`, `sections`. A section has `term`, `section`, `college`, `department`, `totalStudents`, `grades` |
| `bluebook_data.json` | Bluebook's spelling of the name → `courses` → course code → `title`, `sections`. A section has `term`, `section`, `instructorEvaluation`, `courseEvaluation` |
| `simple_syllabus_data.json` | Simple Syllabus's id → `name`, `courses` → course code → `title`, `sections`. A section has `term`, `section`, `syllabusCode` |
| `rmp_data.json` | RMP's id → `name`, `department`, `avgRating`, `avgDifficulty`, `wouldTakeAgainPercent`, `recentReviews` |
| `catalog_data.json` | college → `subjects`, `faculty`, `departments`. A department has its own `subjects` and `faculty`. A subject has `name` and `courses`. A course has `title`, `credit_hours`, `lecture_hours`, `lab_hours`, `transfer_number`, `description` |
| `directory_data.json` | college → department → email → `name`, `titles`, `group`, `profile` |
| `syllabus_emails.json` | syllabus code → the emails in its "Email Address" fields |

A cross-listed class arrives from Simple Syllabus as one course code, "AAS/AMS 2013/2043", with
section "001/002". `split_cross_listed` in `build_professors.py` turns it into its separate courses.

### Step 2: combine_data.py

Its parts are in `pipeline/combine/`:

| File | What it does |
| --- | --- |
| `build_professors.py` | Builds every professor's courses and sections. Its `Combiner` class holds the work in progress |
| `course_codes.py` | Finds what an old course code is today |
| `course_titles.py` | Picks the full version of a cut-off title |
| `catalog_courses.py` | Makes the lists of courses and colleges |
| `professor_names.py` | Reads a name the way each source writes it, and says what it's matched on |
| `match_people.py` | Finds each professor in the directory and on the faculty pages |
| `professor_homes.py` | Gives each professor their college, department and titles |
| `same_names.py` | Reports the names that may be two people |
| `departments.py`, `matched_names.py`, `old_codes.py` | Lists written by hand (see [below](#lists-that-are-written-by-hand)) |
| `schemas.py`, `files.py`, `summary.py` | The fields the data has, where the files are, and what a run prints |

First it builds every professor, one source after another:

| Order | Source | What it adds |
| --- | --- | --- |
| 1 | Grades | Nearly every professor, and every graded section with its grade counts |
| 2 | Bluebook | Each section's two evaluation scores, and sections the spreadsheets don't have |
| 3 | Simple Syllabus | Each section's syllabus. It makes a new section only in a term too new to have grades |
| 4 | Rate My Professors | Each professor's ratings and newest reviews |

How the sources are joined:

- **Sections** are matched on a `SectionKey`: the course code it was taught under, term, and
  section number.
- **Old course codes** are then filed under today's code. `CourseCodes` finds it from the
  catalog's "Formerly" notes and the lists in `old_codes.py`. The run prints the codes that
  neither one settles, and they stay under the old code until they're added to a list.
- **Professors** are matched on a `MatchKey` from `professor_names.py`: the first word of the
  first name and the last word of the surname. "Vaello, Linda R" and "Linda Vaello" are one
  person.
- **When several professors share a name**, a section goes to the one who teaches that course,
  then the one who teaches in that subject. An RMP profile goes to the one it has a review for.
- **When a professor goes by another name**, `OTHER_NAMES` in `matched_names.py` has it. Aaron
  Galliher's RMP profile is Daniel Galliher's.
- **When a new section's syllabus lists several people**, the emails on the syllabus page rule out
  those who only edit it. Then it goes to somebody who has taught the course before, and then to
  whoever is on the fewest syllabi that term.
- **Titles** are cut off at 30 characters in the spreadsheets and on Bluebook. `course_titles.py`
  picks the full version among the titles the same course has had. In `combined_data.json`, a
  title that is a short form of the catalog's becomes the catalog's.
- **A professor's department** in `professors.json` is the one with the most of their sections in their newest
  semester. `departments.py` writes the spreadsheets' abbreviations out in full.

Then it adds what the catalog and the directories know:

- **Courses.** Every course in the catalog is listed. One the catalog doesn't have is kept only if
  it was taught in one of the three newest terms.
- **People.** `match_people.py` matches everyone in the directory and on the faculty pages to a
  professor: by a list written by hand, then their name, then the name in their email, then the
  email on the professor's syllabus.
- **A professor's college, department and titles** come from the directory first, then the faculty
  pages, then the grades. Emails are only used for matching, and are in neither finished file.

It writes five files in `data/`:

| File | What it is |
| --- | --- |
| `professors.json` | Every professor. The extension and the site read it |
| `combined_data.json` | The professors with their college and titles, and the catalog's courses and colleges |
| `same_name_report.md` | Names that may be two people. Nothing is split automatically: a person writes the answer in `professor_splits.json` or `CHECKED_NAMES` |
| `unsure_matches.md` | Professors it couldn't match to the directory for sure. A person adds each one to a list in `matched_names.py` |
| `syllabi_to_read.json` | The syllabi `syllabus_emails.py` has to read next. Empty when there are none |

After writing down an answer, run `combine_data.py` again.

### What professors.json looks like

```
professor's name
├── department            "Mathematics", or null
├── rmp                   a list of their RMP profiles
└── courses
    └── "MAT 1213"
        ├── courseName    its title in the newest semester
        └── semesters
            └── "Fall 2025"   a list of sections, each with:
                              section, title, syllabusCode, grades,
                              instructorEvaluation, courseEvaluation, and oldCode
                              when the course's code changed since
```

What no source had for a section stays `null`. The TypeScript types for this file are the `Raw`
types in `src/utils/gradeData.ts`.

### What combined_data.json looks like

```
├── colleges
│   └── "College of Sciences"
│       └── departments   a list of their names
├── courses
│   └── "MAT 1213"        title, subject, creditHours, lectureHours, labHours, transferNumber,
│                         description, formerTitles, formerCodes, and homes: each college
│                         and department that lists it
└── professors
    └── professor's name  college, department, titles, rmp, and courses. The courses are like the
                          ones in professors.json, without courseName
```

The fields are written out in `pipeline/combine/schemas.py`.

### The catalog PDFs

`data/raw_data/catalog_pdfs/` and `catalog_pdf_text/` are UTSA's catalog PDFs and their text.
They are only for checking `catalog_data.json` by hand. No code reads them.

## The extension

```bash
npm install
```

```bash
npm run build
```

### How it runs in Chrome

1. `manifest.json` loads `dist/content.js` on Schedule Planner and on Banner's registration
   pages. On any other site, clicking the toolbar icon makes `src/background.ts` load it.
2. `src/content/index.ts` finds the registration tables and adds a RowdySearch column with a
   Search button on every row. It also adds the orange tab that opens the sidebar.
3. The sidebar is an `iframe` that loads `dist/index.html`, so the site's CSS and ours can't
   break each other.
4. Inside the `iframe`, `src/main.tsx` starts the React app. `useGradeData.ts` loads
   `data/professors.json`, and `searcher.ts` builds the search index from it.
5. A Search button sends the row's course and instructor to the sidebar, and
   `pageForSection.ts` picks the page to open.

### The folders in src/

| Path | What it holds |
| --- | --- |
| `background.ts` | Opens or closes the sidebar when the toolbar icon is clicked |
| `content/` | What runs on the web page. `sidebar.ts` is the `iframe` and its tab. `searchColumn.ts` adds the column. `schedulePlanner.ts`, `bannerSearchResults.ts`, and `bannerSummary.ts` each read one kind of table |
| `main.tsx`, `App.tsx` | Where the sidebar starts, and which screen it shows |
| `page.ts` | The types every part shares. A `Page` is a screen in the sidebar: search, professor, class, or course |
| `context/` | Which page is on screen, the Back history, and whether Analytical Mode is open |
| `hooks/useGradeData.ts` | Loads the data file, with retries |
| `searcher.ts` | The search engine: typo-tolerant, and it allows one missing word |
| `components/` | The search, professor, class, and course pages and their pieces. `home/` is the home page |
| `components/analytics/` | Analytical Mode: the full screen view, its Plotly charts, table, and picker |
| `utils/gradeData.ts` | Reads `professors.json` into the shape every page uses |
| `utils/grades.ts`, `statistics.ts`, `format.ts` | Median grades, GPA, percents, and the one place numbers are rounded |
| `utils/courses.ts`, `series.ts`, `comparedItems.ts` | Who taught a course, and what Analytical Mode compares |
| `utils/pageForSearch.ts`, `pageForSection.ts` | Where Enter goes, and where a Search button goes |
| `utils/links.ts` | Every link to another website |
| `utils/hostPage.ts` | How the sidebar asks the web page to resize it |

The build makes `dist/sidebar.js` and `dist/content.js` from our code, `dist/plotly.js` from
Plotly, and `dist/libraries.js` from React and the other packages. The file names have no hash,
because `manifest.json` looks for them by name.

The Chrome Web Store upload is a zip of `manifest.json`, `dist/`, and `data/professors.json`.

## The website

```bash
cd site && npm install
```

```bash
cd site && npm run build
```

The site is static. Astro makes every page as an HTML file during the build, and Cloudflare
serves the files. There is no server code.

### How a build goes

1. `scripts/update-slugs.mjs` gives every new professor a permanent address and saves it in
   `slugs.json`. An address never changes once it exists, so `slugs.json` is committed.
2. Astro builds the pages. `src/data/professors.ts` reads `../data/professors.json`.
3. `scripts/check-site.mjs` fails the build for a broken link, a page missing from the sitemap,
   or more files than Cloudflare's free plan allows (20,000).

`npm run deploy` does the build, uploads with `wrangler`, then runs `scripts/indexnow.mjs`,
which tells search engines which pages changed.

### What it shares with the extension

The site imports the extension's code from `../src`, so the two can never show different
numbers.

- `site/src/data/shared.ts` passes on the extension's math and formatting.
- `site/src/search/engine.ts` runs the extension's `searcher.ts` and `pageForSearch.ts`.
- `/compare/` is the extension's Analytical Mode components in a page of their own. React is
  only used there.

### The folders in site/

| Path | What it holds |
| --- | --- |
| `src/pages/` | One file per kind of page. `[brackets]` in a file's name mean one page per professor, course, or subject |
| `src/layouts/Base.astro` | The shell around every page: the head, the header, the footer |
| `src/components/` | The pieces of a page: stats, grade bars, tables, the search box, the share buttons |
| `src/data/` | Reads the data and works out what pages show. `addresses.ts` makes addresses, `summaries.ts` the sentence at the top of each page, `sitemap.ts` the sitemap |
| `src/search/` | The search box. It runs in a web worker on a slim index, a tenth the size of the full data |
| `src/compare/` | Analytical Mode on the site. It downloads the data in pieces by subject |
| `scripts/` | What runs before and after a build, and two helpers for images |
| `public/` | Files copied as they are: `_headers`, `robots.txt`, the extension's screenshots |
| `slugs.json` | Every professor's permanent address |
| `wrangler.jsonc` | Cloudflare's settings |

One name to watch: `site/src/data/catalog.ts` is the site's list of courses and subjects, built
from `professors.json`. It has nothing to do with `catalog_data.json`, UTSA's catalog.

### The pages

| Address | File in `src/pages/` |
| --- | --- |
| `/` | `index.astro` |
| `/professors/` | `professors/index.astro` |
| `/professors/sean-beatty/` | `professors/[professor]/index.astro` |
| `/professors/sean-beatty/mat-1213/` | `professors/[professor]/[course].astro` |
| `/courses/mat-1213/` | `courses/[course].astro` |
| `/subjects/` and `/subjects/mat/` | `subjects/index.astro`, `subjects/[subject].astro` |
| `/compare/` | `compare.astro` |
| `/about/`, `/data/`, `/extension/`, `/privacy/`, `/contact/` | one file each |
| `/search-index.<fingerprint>.json` | `search-index.[fingerprint].json.ts` |
| `/compare-data/<number>.<fingerprint>.json` | `compare-data/[file].json.ts` |
| The sitemaps | `sitemap-index.xml.ts`, `sitemap.xml.ts`, `sitemap-[part].xml.ts` |

## Tests

| Test | Command | Needs |
| --- | --- | --- |
| Pipeline | `.venv/bin/python -m pytest tests/pipeline` | Nothing. It uses saved pages in `tests/pipeline/fixtures/` and never goes online |
| Extension search | `npm run test:search` | `data/professors.json` |
| Extension accuracy | `.venv/bin/python tests/extension/accuracy.py` | `npm run build`, Playwright's Chromium |
| Extension chaos | `.venv/bin/python tests/extension/chaos.py` | the same |
| Site search | `cd site && npm run test:search` | `data/professors.json` |
| Site compare | `cd site && npm run test:compare` | `cd site && npm run build` |
| Site IndexNow | `cd site && npm run test:indexnow` | Nothing. It never calls the real IndexNow |
| Site accuracy | `.venv/bin/python tests/site/site_accuracy.py` | `cd site && npm run build` |
| Site chaos | `.venv/bin/python tests/site/site_chaos.py` | the same, and Playwright's Chromium |

The accuracy tests work every number out again from the data file, with exact fractions and none
of the app's code. The chaos tests break files on purpose and check that the sidebar or the site
says what's wrong and recovers.

## Lists that are written by hand

The code can't work these out, so a person keeps them. When a run prints something new, one of
these may need a line.

| Where | What it lists |
| --- | --- |
| `MOVED`, `KEPT`, `RENAMED_SUBJECTS` in `pipeline/combine/old_codes.py` | Courses and subjects UTSA gave a new code |
| `data/professor_splits.json` | Names confirmed to be two people |
| `OTHER_NAMES` in `pipeline/combine/matched_names.py` | A professor's other names in any source |
| `SOMEBODY_ELSE`, `ONE_PERSON`, `TWO_PEOPLE` in the same file | Who a similar name in the directory is |
| `CHECKED_NAMES` in the same file | Names `same_name_report.md` leaves out, because there is nothing to split |
| `DEPARTMENT_NAMES`, `SHARED_UNITS` in `pipeline/combine/departments.py` | Department abbreviations written out, and units everyone teaches in |
| `CATALOG_NAMES`, `NOT_IN_CATALOG` in the same file | What the catalog calls a department, and places it has no department for |
| `SAME_DEPARTMENT` in `pipeline/collectors/professors.py` | Departments the faculty pages name differently from the catalog |
| `KEYWORDS` in `pipeline/collectors/catalog.py` | Which catalog menu entries are colleges |
| `PAGES` in `site/src/data/sitemap.ts` | The site's pages that aren't made from the data |
| The site's address, `https://rowdysearch.com` | Written in four files: `astro.config.mjs`, `src/data/site.ts`, `scripts/check-site.mjs`, `scripts/indexnow.mjs` |

## What git keeps

| Kept | Why |
| --- | --- |
| `dist/` | Anyone can load the extension without building it |
| `data/professors.json` | The extension reads it straight from the folder |
| `site/slugs.json` | Addresses must come out the same on every computer |

| Left out | Why |
| --- | --- |
| `site/dist/`, `node_modules/`, `.venv/` | Made by a build or an install |
| `*.zip` | Chrome Web Store uploads |
| `.claude/` | Agent files and reports stay on this computer |
| `site/.indexnow-sent.json` | Only matters on the computer that uploads the site |
| `.rowdysearch/`, `utsa-browser/`, `REGISTRATION PAGES/` | They hold personal details and must never be committed |

## How the code is written

- Code is written to be read by a junior developer. Names say what a thing is.
- Comments say why, not what.
- The pipeline's Python has explicit type annotations.
- `npm run format` puts the TypeScript in the project's layout, with lines of 100 characters or
  less.
- Never edit `dist/` or `site/dist/`. Change `src/` or `site/src/` and build.
- Pipeline tests use real saved pages and real descriptions, not made-up ones.
