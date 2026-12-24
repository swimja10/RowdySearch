import json
import time
from collections.abc import Callable
from concurrent.futures import ProcessPoolExecutor
from multiprocessing import Value
from multiprocessing.sharedctypes import Synchronized
from typing import TypedDict

from playwright.sync_api import (
    Browser,
    Error as PlaywrightError,
    Locator,
    Page,
    Route,
    sync_playwright,
)

from collectors.common_format import save, RAW_DIR

FACULTY_BOX = "#ctl00_MainContentSearchQuery_searchCriteriaEntry_FacultyTitleTxtBox"
NEXT_BTN = "#ctl00_MainContent_mainContent1_PagerImgBtn_NextTOP"
PAST_COURSES = "#ctl00_MainContent_mainContent1_CourseTermSelectRBL_2"

CURRENT_PAGE = "#ctl00_MainContent_mainContent1_CurrentPage"
LAST_PAGE = "#ctl00_MainContent_mainContent1_TotalPages"
TOTAL_ROWS = "#ctl00_MainContent_mainContent1_TotalRows"

# Bluebook's table cells have no names of their own, so each column is found by
# its width
SEMESTER = '[style="width: 60px;"]'
COURSE_ID = '[style="width: 85px;"]'
COURSE_NAME = '[style="width: 180px;"]'
INSTRUCTOR_EVALUATION = '[style="width: 120px;"]'
COURSE_EVALUATION = '[style="width: 115px; vertical-align: middle"]'
TABLE_ROW = ".infoTable"
PROFESSOR_NAME = '[style="width: 130px;"]'


class Section(TypedDict):
    term: str  # "Fall 2024"
    section: str  # "001"
    instructorEvaluation: float | None  # out of 5. None when Bluebook shows no score
    courseEvaluation: float | None  # the same, for the course


class Course(TypedDict):
    title: str  # as Bluebook writes it
    sections: list[Section]


class Professor(TypedDict):
    courses: dict[str, Course]  # "ACC 2013" -> the course


# The professor's name as Bluebook writes it -> the professor. It is not always the
# name that was searched for.
Professors = dict[str, Professor]

# What tells one row of the results table from another:
# (professor name, course id, section, term)
RowKey = tuple[str, str, str, str]

# Set once in each worker process by init_worker. They are not passed as arguments
# because a shared counter can only be handed to a process when it starts.
progress: Synchronized | None = None  # how many professors are searched so far
run_start: float | None = None  # when the run began, from time.time()


def init_worker(counter: Synchronized, start: float) -> None:
    global progress, run_start
    progress = counter
    run_start = start


def report_progress(total: int, every: int = 100) -> None:
    if progress is None or run_start is None:
        raise RuntimeError("init_worker has to run before report_progress")
    with progress.get_lock():
        progress.value += 1
        done: int = progress.value
    if done % every == 0 or done == total:
        per_professor: float = (time.time() - run_start) / done
        remaining: float = per_professor * (total - done) / 60
        print(f"{done} of {total} searched | ~{remaining:.0f} min left")


def wait_for_new_page(page: Page, action: Callable[[], None]) -> None:
    # the wait has to start before the click, or a fast page load is missed
    with page.expect_navigation(wait_until="domcontentloaded"):
        action()


def block_extras(route: Route) -> None:
    """Skips images, styles and fonts, so pages load faster."""
    if route.request.resource_type in ("image", "stylesheet", "font"):
        route.abort()
    else:
        route.continue_()


def click_faculty(page: Page) -> None:
    page.get_by_role("radio", name="Faculty").click()


def click_past_courses(page: Page) -> None:
    radio: Locator = page.locator(PAST_COURSES)
    if radio.count() == 0:
        return
    if not radio.is_checked():
        wait_for_new_page(page, lambda: radio.click())


def search_faculty(page: Page, name: str) -> None:
    page.locator(FACULTY_BOX).fill(name)
    wait_for_new_page(page, lambda: page.keyboard.press("Enter"))


def click_next_button(page: Page) -> None:
    wait_for_new_page(page, lambda: page.locator(NEXT_BTN).click())


def open_bluebook(browser: Browser) -> Page:
    page: Page = browser.new_page()
    page.route("**/*", block_extras)
    page.goto("https://bluebook.utsa.edu/")
    click_faculty(page)
    return page


def term_parser(term: str) -> str:
    semester, year = term.split()

    match semester:
        case "Sum":
            semester = "Summer"
        case "Spr":
            semester = "Spring"

    return f"{semester} {year}"


def read_score(text: str) -> float | None:
    # a score reads "3.3 / 5.0" with "15 students responded" under it. A cell with no
    # score has no period in it
    if "." not in text:
        return None

    return float(text.split()[0])


def add_section(
    data: Professors,
    professor_name: str,
    term: str,
    course_id: str,
    section: str,
    course_name: str,
    instructor_evaluation: float | None,
    course_evaluation: float | None,
) -> None:
    courses: dict[str, Course] = data.setdefault(professor_name, {"courses": {}})[
        "courses"
    ]
    sections: list[Section] = courses.setdefault(
        course_id, {"title": course_name, "sections": []}
    )["sections"]

    new_section: Section = {
        "term": term,
        "section": section,
        "instructorEvaluation": instructor_evaluation,
        "courseEvaluation": course_evaluation,
    }

    if new_section not in sections:
        sections.append(new_section)


def read_rows(page: Page, data: Professors) -> set[RowKey]:
    keys: set[RowKey] = set()

    for row in page.locator(TABLE_ROW).all():
        professor_name: str = row.locator(PROFESSOR_NAME).inner_text()
        semester: str = term_parser(row.locator(SEMESTER).inner_text())
        course_id, section = row.locator(COURSE_ID).inner_text().split(".", 1)
        course_name: str = row.locator(COURSE_NAME).inner_text()
        instructor_evaluation: float | None = read_score(
            row.locator(INSTRUCTOR_EVALUATION).inner_text()
        )
        course_evaluation: float | None = read_score(
            row.locator(COURSE_EVALUATION).inner_text()
        )

        add_section(
            data,
            professor_name,
            semester,
            course_id,
            section,
            course_name,
            instructor_evaluation,
            course_evaluation,
        )
        keys.add((professor_name, course_id, section, semester))

    return keys


def page_through(page: Page, data: Professors, verbose: bool = False) -> set[RowKey]:
    seen: set[RowKey] = set()
    last_page: int = 0
    while True:
        seen |= read_rows(page, data)
        current_page: int = int(page.locator(CURRENT_PAGE).input_value())
        total_pages: int = int(page.locator(LAST_PAGE).input_value())
        if verbose:
            print(
                f"    page {current_page} of {total_pages} | {len(seen)} rows this pass"
            )
        if current_page >= total_pages:
            return seen
        if current_page <= last_page:
            # Next didn't move us forward; stop instead of looping forever.
            print(
                f"    stuck on page {current_page} of {total_pages}, stopping this pass"
            )
            return seen
        last_page = current_page
        click_next_button(page)


def scrape_professor(
    page: Page,
    data: Professors,
    professor: str,
    max_passes: int = 10,
    verbose: bool = False,
) -> bool:
    """Returns False when rows are still missing after max_passes."""
    # Bluebook's row order within a term isn't stable between page loads, so
    # a single pass can skip rows. Re-page until we've seen TotalRows unique rows.
    seen: set[RowKey] = set()
    for attempt in range(1, max_passes + 1):
        search_faculty(page, professor)
        click_past_courses(page)
        expected: int = int(page.locator(TOTAL_ROWS).input_value() or 0)
        seen |= page_through(page, data, verbose)
        if verbose:
            print(f"  {professor}: pass {attempt} | {len(seen)} of {expected} rows")
        if len(seen) >= expected:
            return True
    # after max_passes the professor is kept with the rows that were found
    print(f"{professor}: {len(seen)} of {expected} rows after {max_passes} passes")
    return False


def scrape_data_chunk(
    worker_id: int, professors: list[str], total: int
) -> tuple[Professors, list[str], list[str]]:
    data: Professors = {}
    failed: list[str] = []
    short: list[str] = []  # professors with rows still missing

    with sync_playwright() as playwright:
        browser: Browser = playwright.chromium.launch()
        page: Page = open_bluebook(browser)

        for professor in professors:
            complete: bool = True  # a professor that fails goes in failed, not short
            try:
                complete = scrape_professor(page, data, professor)
            except PlaywrightError as error:
                print(
                    f"[worker {worker_id}] {professor} failed ({type(error).__name__}), retrying once"
                )
                page.close()
                page = open_bluebook(browser)
                try:
                    complete = scrape_professor(page, data, professor)
                except PlaywrightError:
                    failed.append(professor)

            if not complete:
                short.append(professor)
            report_progress(total)

        browser.close()

    return data, failed, short


def merge(total_data: Professors, chunk_data: Professors) -> None:
    # two workers can hold the same professor, because the name comes from Bluebook's
    # row and not from the search. update() would keep only one worker's courses
    for name, professor in chunk_data.items():
        for course_id, course in professor["courses"].items():
            for s in course["sections"]:
                add_section(
                    total_data,
                    name,
                    s["term"],
                    course_id,
                    s["section"],
                    course["title"],
                    s["instructorEvaluation"],
                    s["courseEvaluation"],
                )


def collect_bluebook(workers: int = 4, professor_limit: int | None = None) -> None:
    # the professors to search are the ones in the grade data, so that file comes first
    with open(RAW_DIR / "grade_distribution_data.json") as f:
        professor_list: list[str] = list(json.load(f).keys())[:professor_limit]

    # worker 1 gets professors 1, 5, 9..., worker 2 gets 2, 6, 10..., and so on
    data_chunks: list[list[str]] = [professor_list[i::workers] for i in range(workers)]
    total: int = len(professor_list)
    counter: Synchronized = Value("i", 0)
    data: Professors = {}
    failed: list[str] = []
    short: list[str] = []
    start: float = time.time()

    with ProcessPoolExecutor(
        max_workers=workers, initializer=init_worker, initargs=(counter, start)
    ) as pool:
        for chunk_data, chunk_failed, chunk_short in pool.map(
            scrape_data_chunk, range(1, workers + 1), data_chunks, [total] * workers
        ):
            merge(data, chunk_data)
            failed += chunk_failed
            short += chunk_short

    # nothing is saved until here: a run that is stopped early keeps nothing
    save(data, "bluebook_data.json")
    print("Bluebook is finally done...")
    print(
        f"Done: {len(data)} professors | failed: {failed} | took {(time.time() - start) / 60:.1f} min"
    )
    print(f"rows still missing after every pass: {short}")


def try_names(
    names: tuple[str, ...] = ("Dunn, Christopher", "Heaps, John", "Professor, Evil"),
) -> None:
    started: float = time.time()
    data: Professors = {}
    with sync_playwright() as playwright:
        browser: Browser = playwright.chromium.launch()
        page: Page = open_bluebook(browser)
        for name in names:
            start: float = time.time()
            print(f"{name}:")
            scrape_professor(page, data, name, verbose=True)
            print(f"  took {time.time() - start:.1f}s")
        browser.close()

    print(f"{(time.time() - started) / 60:.1f} min total")
    for name, professor in data.items():
        print(
            name,
            sum(len(course["sections"]) for course in professor["courses"].values()),
        )


# Running this file tries a few names and saves nothing. The full run is
# collect_bluebook(), which run_collectors.py calls.
if __name__ == "__main__":
    try_names()
