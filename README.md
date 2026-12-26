<p align="center">
  <img src="public/icons/icon-128.png" alt="RowdySearch logo" width="128" height="128">
</p>

# RowdySearch

**Pick the right UTSA professor in one click.** RowdySearch is a Chrome extension that puts grade distributions, Bluebook course evaluations, Rate My Professors ratings, and the latest syllabus next to every class while you register.

Built by Jacob Swim.

## Use it on the web
No install needed. Look up any UTSA professor, course, or class on any device: https://rowdysearch.com

## Download the Chrome Extension
RowdySearch: https://chromewebstore.google.com/detail/geiimkdngembhenfhcnbmlfgbclheoek?utm_source=item-share-cb

## Try it (If you want to download this repo)

No building needed. The built extension is already in `dist/`.

1. Clone or download this repo.
2. Open `chrome://extensions` and turn on **Developer mode** (top right).
3. Click **Load unpacked** and pick this folder (the one with `manifest.json` in it).
4. Pin RowdySearch from the puzzle-piece menu so its icon stays in the toolbar.
5. Open Schedule Planner or Banner's class search and click any **Search** button, or click the toolbar icon on any site.

## Images
<img width="1280" height="800" alt="r2" src="https://github.com/user-attachments/assets/e85ce7fa-e019-4b11-ae3b-d87b2c6b74e3" /> <img width="403" height="488" alt="r3" src="https://github.com/user-attachments/assets/518d1b1d-fb6c-4091-b673-d9ec74ab6d75" />

## Inspiration

Joining a class is like getting into a relationship. You are going to be with that professor for months, and the last thing you want is to be stuck with one you hate. So before registering, you look them up on Rate My Professors, then on Simple Syllabus, then you go hunting for grade data.

It is boring, tedious work, and it takes about 10 minutes per professor. RowdySearch turns those 10 minutes into one click. It also adds the piece that matters most and is hardest to find: real grade distribution data, so you are judging a professor on what students actually earned instead of on a handful of reviews.

## What it does

| Feature | What you get |
| --- | --- |
| **Search buttons** | A **RowdySearch** column gives every class a **Search** button that opens that professor's class: median grade, Bluebook and Rate My Professors ratings, and the latest syllabus. It appears in Schedule Planner's section tables and Shopping Cart; in Banner's class search results (Browse Classes, and Register for Classes' Find Classes tab), in place of the mostly empty Linked Sections column (courses with a lab keep their View Linked button under Search); and in the Summary table of Register for Classes. |
| **Bluebook ratings** | UTSA's own end-of-semester course evaluations: the instructor and course ratings (out of 5), averaged over every section, on every professor, class, and course page and in Analytical Mode. |
| **Sidebar anywhere** | Click the toolbar icon, or the orange RowdySearch tab on the right edge of the page, to open or close the sidebar on any website. (It can't open on Chrome's own `chrome://` pages.) |
| **Analytical Mode** | The orange Venn diagram in the sidebar's top right corner opens a full screen view for comparing up to 8 professors, whole courses, or one professor's class. It starts out comparing whatever page you opened it from. |
| **Share and review** | The sidebar's home page shares RowdySearch to GroupMe, X, Reddit, Instagram, email, and more (the › arrow shows the rest), copies its link, and links straight to its reviews on the Chrome Web Store. |

Analytical Mode shows four things side by side:

| View | Details |
| --- | --- |
| Grade distribution chart | F to A+, as percent or students, lines or bars, each grade or "at or above" |
| Median Grade chart | Every subject you are comparing on one chart |
| Comparison table | Average GPA, % above or below the course average, A's, D/F, withdrawals, Bluebook, RMP |
| Reviews | Everyone's RMP reviews in one place |

### Searching

In the sidebar or in Analytical Mode, type a search and press **Enter**:

| You type | Enter opens |
| --- | --- |
| `Sean Beatty` | His professor page: Bluebook and RMP stats, reviews, median grade across every class |
| `Beatty MAT 1213` | His MAT 1213 page: median grade, latest syllabus, every semester |
| `linear algebra`, `MAT 1213`, or `MAT1213` | The course page: every professor who teaches it, side by side |

## How we built it

| Layer | Tools |
| --- | --- |
| Extension | Chrome extension APIs (Manifest V3) |
| Sidebar UI | React, TypeScript, Tailwind CSS, Vite |
| Charts and motion | Plotly.js, anime.js |
| Search | Our own typo-tolerant search engine (`src/searcher.ts`) |
| Grade data | Official UTSA grade distributions, obtained straight from the university through a public records request |
| Syllabi, evaluations, and reviews | Simple Syllabus, Bluebook, and Rate My Professors, gathered with the collectors in `pipeline/collectors/` |
| Data pipeline | Python (`pipeline/combine_data.py`) merges the grades, evaluations, syllabi, and reviews, and adds the catalog and the college directories |

### Where the grade data comes from

The grade data is not scraped. We filed a public records request with UTSA under the Texas Public Information Act (Texas Government Code, Chapter 552), and the university sent us the grade distributions directly. That means every median, chart, and comparison in RowdySearch is built on the school's own official records.

## Challenges we ran into

We started with Fuse.js for search and hit two problems: it was slow on our data, and it struggled when a professor's name had changed. Life happens, and people change their names or surnames. So we built our own search engine, one that tolerates a whole wrong word in a query and is faster than Fuse.js on this data set.

The approach is a process of elimination that runs the cheapest checks first.

1. **Index ahead of time.** We build an index of every unique word in the data set and which professor-course entries contain it.
2. **Split the query.** At search time the query becomes a set of unique words, each compared against the index.
3. **Exact matches pass immediately.**
4. **Everything else gets a typo budget** based on word length: none for short words and course numbers, one for medium words, two for long ones.
5. **Reject on length first.** If two words differ in length by more than the budget, the pair is thrown out with no further work. "smth" and "hi" are rejected on length alone.
6. **Edit distance only for the survivors.** "smth" and "smith" pass with a distance of 1.
7. **Allow one missing word.** An entry stays in the results if it matches all but one of the query words, which is how a professor is still found after a surname change.
8. **Rank by similarity.** Each query word scores $1 - \frac{\text{edit distance}}{\max(\text{len}_1, \text{len}_2)}$, and the entry's score is the average across the query words.

Worked example: "smth" against "smith" scores $1 - \frac{1}{5} = 0.8$. If the other query word matches exactly, it scores $1$, and the entry's score is $\frac{0.8 + 1}{2} = 0.9$. The highest scores are shown first.

## Accomplishments that we're proud of

The search engine is the piece we are proudest of technically: a homemade algorithm that beat a well-known library on our own data.

The accomplishment most students will care about is the grade data. You don't just see a professor's median grade; you see how it compares to other professors and to the course as a whole. That answers the question every student actually has: is this professor hard, or is the course hard? We believe RowdySearch is something every UTSA student should be using at registration time.

## What we learned

| Lesson | Where it came from |
| --- | --- |
| Presenting data clearly in Plotly | The grade distribution and Median Grade charts |
| Balancing complexity and simplicity | Deciding what belongs in Analytical Mode and what doesn't |
| Deploying web scrapers to gather data | The Simple Syllabus and RMP scrapers |
| Public data is there if you ask for it | Getting official grade distributions from UTSA through a public records request |
| A homemade algorithm can beat a library | Replacing Fuse.js with our own search |

## What's next for RowdySearch

AI integration: upload your transcript, and RowdySearch recommends which courses to take next based on your degree plan, with the best professor for each.

---

## For developers

### Working on the code

```bash
npm install
npm run build
```

`npm run build` updates `dist/`. **Commit `dist/` along with your code changes**, since that's what everyone else's Chrome runs. Then press the reload button on the extension's card in `chrome://extensions`, and reload any open Schedule Planner tabs.

`npm run dev` opens the sidebar as a normal web page with hot reload. The RowdySearch columns and tab only appear once the extension is loaded in Chrome.

Never edit `dist/` or `site/dist/` by hand. The build writes them, squeezed onto long lines, and overwrites them every time. The code to change is in `src/` (the extension) and `site/src/` (the website). For example, the website's privacy page is `site/src/pages/privacy.astro`.

Before you commit, put the code in the project's layout (lines of 100 characters or less):

```bash
npm run format
```

`npm run format:check` only reports which files are off, without changing them. The settings are in `.prettierrc.json`.

Try the searcher in the terminal:

```bash
node tools/try_search.ts "Darrn Meritz WRC"
```

Running a `.ts` file directly with `node` needs Node.js 22.18 or newer. On Node 22.6 through 22.17, add the flag: `node --experimental-strip-types tools/try_search.ts "Darrn Meritz WRC"`.

### Testing

```bash
npm run test:search
```

Checks that searches students actually type open the right page, using the real data.

```bash
npm run build
.venv/bin/python tests/extension/chaos.py
```

```bash
.venv/bin/python tests/extension/accuracy.py
```

The accuracy test. First it checks that `data/professors.json` holds exactly what the collectors gathered: every graded section with the same grade counts, and every Bluebook score. Then it opens the professor page, a class page, that course's page, and Analytical Mode for 40 random professors (plus a few always checked), reads every number on screen, and checks it against an answer worked out separately with exact fractions, so a rounding mistake or a number that differs between the sidebar and Analytical Mode fails the test (`--sample 200` for more professors).

The chaos test, in the spirit of Netflix's Chaos Monkey: it runs the built sidebar on a fake Schedule Planner page and breaks it on purpose. Files load slowly, fail, or arrive cut off; the professor data is corrupted; and pages, charts, and Analytical Mode crash. Each time, the sidebar must never go see-through or blank, must say what's wrong, and must come back once things work again, with reloading only as the last resort. After the fixed scenarios it runs 25 random "monkey" runs (`--monkey 100` for more, `--only <name>` for one scenario, `--headed` to watch). It needs Playwright's Chromium: `pip install -r requirements.txt`, then `playwright install chromium`.

### Updating the data

1. For new semesters of grades, file a new public records request with UTSA (through the online portal on [utsa.edu/openrecords](https://www.utsa.edu/openrecords/), by email to PublicInfo@utsa.edu, or by mail to the Office of Legal Affairs) and add the spreadsheets they send to `data/grade_spreadsheets/`.
2. Run `python3 pipeline/run_collectors.py` to collect the UTSA catalog, the college directories, grades, Rate My Professors, Simple Syllabus, and Bluebook into `data/raw_data/`. It then combines them, so step 3 is only for running that part again.
3. Run `python3 pipeline/combine_data.py` to rebuild `data/professors.json` and `data/combined_data.json`. It also writes `data/same_name_report.md`, a list of names that may be two different professors.
4. Look over that report. If a name really is two people, add it to `data/professor_splits.json` (the report shows what to paste) and run `pipeline/combine_data.py` again.
5. If the run says there are syllabi to read, run `python3 -m collectors.syllabus_emails` from the `pipeline` folder, then `combine_data.py` again. The professors it still can't match to the college directories are in `data/unsure_matches.md`: settle each one in `pipeline/combine/matched_names.py`.
6. Reload the extension. (No build needed: the sidebar reads the data file directly.)

`tests/pipeline/` checks the collectors and `combine_data.py` without going online: `.venv/bin/python -m pytest tests/pipeline`. [ARCHITECTURE.md](ARCHITECTURE.md) explains how the pipeline joins its sources.

### How it fits together

| File | What it does |
| --- | --- |
| `manifest.json` | Tells Chrome about the icon, its permissions, and which sites get the sidebar on their own |
| `dist/` | The built extension that Chrome runs (made by `npm run build`, committed on purpose). `plotly.js` is the chart library and `libraries.js` is React and the other npm packages; the rest is our code |
| `data/professors.json` | Every professor's grades, syllabi, Bluebook evaluations, and RMP data. The sidebar reads it from here |
| `src/background.ts` | Opens or closes the sidebar on the current page when you click the toolbar icon |
| `src/content/` | Runs on the page: the sidebar and its RowdySearch tab, and the RowdySearch column (`searchColumn.ts`) with one file per table that reads it (`schedulePlanner.ts`, `bannerSearchResults.ts`, `bannerSummary.ts`) |
| `index.html`, `src/main.tsx`, `src/App.tsx` | The sidebar (React + Tailwind) |
| `src/context/` | Which page the sidebar is on, plus the Back history |
| `src/components/` | The search, professor, class, and course pages and their pieces. `home/` is the home page: example searches, sharing, and reviews |
| `src/components/analytics/` | Analytical Mode: the full screen panel, its charts (Plotly), table, and picker |
| `src/utils/subjects.ts`, `series.ts`, `statistics.ts` | What Analytical Mode compares, the chart colors, and the math (GPA, percentages) |
| `src/searcher.ts` | Finds professors and courses, even with typos |
| `src/utils/` | Reads the JSON, works out median grades and Bluebook averages, and builds every outside link (`links.ts`) |

### Repo structure

<details>
<summary>Full file tree</summary>

```
RowdyLookup
├── README.md
├── .gitignore
├── .oxlintrc.json
├── manifest.json
├── package.json
├── package-lock.json
├── index.html
├── vite.config.ts
├── tsconfig.json
├── tsconfig.app.json
├── tsconfig.node.json
├── requirements.txt   (Python packages for the pipeline and the tests)
├── pipeline   (the Python that makes the data)
│   ├── run_collectors.py   (runs the whole pipeline)
│   ├── combine_data.py   (merges what the collectors saved into data/professors.json)
│   ├── collectors   (one file for each source)
│   │   ├── blue_book.py
│   │   ├── catalog.py
│   │   ├── catalog_types.py
│   │   ├── common_format.py
│   │   ├── directory.py
│   │   ├── grade_distribution.py
│   │   ├── must_find.py
│   │   ├── professors.py
│   │   ├── rmp.py
│   │   ├── simple_syllabus.py
│   │   └── syllabus_emails.py
│   └── combine   (the parts of combine_data.py)
│       ├── build_professors.py
│       ├── catalog_courses.py
│       ├── course_codes.py
│       ├── course_titles.py
│       ├── departments.py
│       ├── files.py
│       ├── match_people.py
│       ├── matched_names.py
│       ├── old_codes.py
│       ├── professor_homes.py
│       ├── professor_names.py
│       ├── same_names.py
│       ├── schemas.py
│       └── summary.py
├── data
│   ├── professors.json   (what the sidebar and the website read)
│   ├── combined_data.json   (the professors, with the catalog's courses and colleges)
│   ├── professor_splits.json   (names confirmed to be two people, written by hand)
│   ├── same_name_report.md   (names that may be two people)
│   ├── unsure_matches.md   (professors to match to the directory by hand)
│   ├── syllabi_to_read.json   (syllabi whose emails are still needed)
│   ├── grade_spreadsheets   (UTSA's grade distribution spreadsheets)
│   └── raw_data   (what each collector saved)
│       ├── bluebook_data.json
│       ├── catalog_data.json
│       ├── directory_data.json
│       ├── grade_distribution_data.json
│       ├── rmp_data.json
│       ├── simple_syllabus_data.json
│       └── syllabus_emails.json
├── tools
│   └── try_search.ts   (try the search from the terminal)
├── site   (the website, rowdysearch.com)
├── dist   (built extension, committed on purpose)
│   ├── background.js
│   ├── content.js
│   ├── index.html
│   ├── libraries.js
│   ├── plotly.js
│   ├── rolldown-runtime.js
│   ├── sidebar.css
│   ├── sidebar.js
│   └── icons
│       ├── icon-128.png
│       ├── icon-16.png
│       ├── icon-32.png
│       └── icon-48.png
├── public
│   └── icons
│       ├── icon-128.png
│       ├── icon-16.png
│       ├── icon-32.png
│       └── icon-48.png
├── tests
│   ├── pipeline   (the pipeline's tests, and the saved pages they use)
│   ├── extension   (chaos.py, accuracy.py, search.test.ts)
│   └── site   (site_chaos.py, site_accuracy.py, and the site's .test.ts files)
└── src
    ├── App.tsx
    ├── background.ts
    ├── index.css
    ├── main.tsx
    ├── page.ts
    ├── plotly-basic.d.ts
    ├── searcher.ts
    ├── components
    │   ├── AnalyticsButton.tsx
    │   ├── Button.tsx
    │   ├── ClassCard.tsx
    │   ├── ClassPage.tsx
    │   ├── CoursePage.tsx
    │   ├── ExternalLink.tsx
    │   ├── GradeBars.tsx
    │   ├── Header.tsx
    │   ├── ProfessorPage.tsx
    │   ├── ProfessorStats.tsx
    │   ├── Reviews.tsx
    │   ├── SearchPage.tsx
    │   ├── Section.tsx
    │   ├── SyllabusLinks.tsx
    │   ├── VennIcon.tsx
    │   ├── home   (the home page)
    │   │   ├── Home.tsx
    │   │   ├── ReviewCard.tsx
    │   │   ├── ShareCard.tsx
    │   │   └── shareTargets.ts
    │   └── analytics   (Analytical Mode)
    │       ├── AnalyticsMode.tsx
    │       ├── ComparingList.tsx
    │       ├── ComparisonTable.tsx
    │       ├── GradeDistributionChart.tsx
    │       ├── MedianChart.tsx
    │       ├── PlotlyChart.tsx
    │       ├── ProfessorReviews.tsx
    │       ├── SeriesName.tsx
    │       ├── SubjectPicker.tsx
    │       └── Toggle.tsx
    ├── content   (runs on the web page)
    │   ├── bannerSearchResults.ts
    │   ├── bannerSummary.ts
    │   ├── index.ts
    │   ├── schedulePlanner.ts
    │   ├── searchColumn.ts
    │   └── sidebar.ts
    ├── context
    │   ├── LookupProvider.tsx
    │   └── useLookup.ts
    ├── hooks
    │   └── useGradeData.ts
    └── utils
        ├── clipboard.ts
        ├── courses.ts
        ├── format.ts
        ├── gradeData.ts
        ├── grades.ts
        ├── hostPage.ts
        ├── links.ts
        ├── pageForSearch.ts
        ├── pageForSection.ts
        ├── semesters.ts
        ├── series.ts
        ├── statistics.ts
        └── subjects.ts
```

</details>
