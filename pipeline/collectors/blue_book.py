import json
import time
from concurrent.futures import ProcessPoolExecutor
from multiprocessing import Value
from multiprocessing.sharedctypes import Synchronized
from pathlib import Path
from typing import TypedDict

import requests
from bs4 import BeautifulSoup, Tag

from collectors.common_format import save, RAW_DIR
from collectors.must_find import must_find

BLUEBOOK_URL = "https://bluebook.utsa.edu/"
BLUEBOOK_FILE = "bluebook_data.json"
# the answers that mean Bluebook is turning us away, or wants fewer requests
REFUSALS = (401, 403, 429, 503)
SECONDS_BETWEEN = 0.2  # each worker waits this long before each request

# The names of the boxes and buttons in Bluebook's form
SEARCH = "ctl00$MainContentSearchQuery$searchCriteriaEntry$"
SEARCH_TYPE = SEARCH + "SearchTypeRBL"
FACULTY_BOX = SEARCH + "FacultyTitleTxtBox"
SEARCH_BTN = SEARCH + "SearchBtn"

RESULTS = "ctl00$MainContent$mainContent1$"
WHICH_COURSES = RESULTS + "CourseTermSelectRBL"
NEXT_BTN = RESULTS + "PagerImgBtn_NextTOP"
CURRENT_PAGE = RESULTS + "CurrentPage"
LAST_PAGE = RESULTS + "TotalPages"
TOTAL_ROWS = RESULTS + "TotalRows"

# Bluebook's table cells have no names of their own, so each column is found by
# its width
SEMESTER = "width: 60px;"
COURSE_ID = "width: 85px;"
COURSE_NAME = "width: 180px;"
INSTRUCTOR_EVALUATION = "width: 120px;"
COURSE_EVALUATION = "width: 115px; vertical-align: middle"
TABLE_ROW = "infoTable"
PROFESSOR_NAME = "width: 130px;"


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
stopped: Synchronized | None = None  # 1 once a worker has had to stop, so the rest do too


def init_worker(counter: Synchronized, start: float, stop: Synchronized) -> None:
    global progress, run_start, stopped
    progress = counter
    run_start = start
    stopped = stop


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


class Stopped(Exception):
    """Another worker had to stop, so this one does too."""


def wait_for_turn() -> None:
    """Goes before every request: a short pause, or the end of the run."""
    if stopped is not None and stopped.value:
        raise Stopped
    time.sleep(SECONDS_BETWEEN)


def clean(text: str) -> str:
    """Turns line breaks, double spaces and non-breaking spaces into single spaces."""
    return " ".join(text.split())


def read_response(response: requests.Response) -> BeautifulSoup:
    response.raise_for_status()
    return BeautifulSoup(response.content, "html.parser")


def is_refusal(error: Exception) -> bool:
    return (
        isinstance(error, requests.HTTPError)
        and error.response is not None
        and error.response.status_code in REFUSALS
    )


def open_bluebook() -> tuple[requests.Session, BeautifulSoup]:
    """Starts a new visit to Bluebook. Every search is sent from the page it returns."""
    wait_for_turn()
    session: requests.Session = requests.Session()
    return session, read_response(session.get(BLUEBOOK_URL, timeout=60))


def is_chosen(page: BeautifulSoup, name: str, value: str) -> bool | None:
    """Whether one of the page's round buttons is chosen. None when it isn't there."""
    button: Tag | None = page.find("input", attrs={"name": name, "value": value})
    if button is None:
        return None
    return button.has_attr("checked")


def click(
    session: requests.Session,
    page: BeautifulSoup,
    button: str,
    changes: dict[str, str] | None = None,
) -> BeautifulSoup:
    """Clicks a button on the page and returns the page that comes back. Bluebook is one big
    form: a click sends the whole form back, along with the name of the button."""
    fields: dict[str, str] = {}
    for box in must_find(page, "form", id="aspnetForm").find_all("input"):
        kind: str = str(box.get("type"))
        # a browser leaves out the buttons, and the round buttons that aren't chosen
        if not box.has_attr("name") or kind in ("image", "button"):
            continue
        if kind == "radio" and not box.has_attr("checked"):
            continue
        fields[str(box["name"])] = str(box.get("value", ""))

    fields.update(changes or {})
    fields["__EVENTTARGET"] = button
    wait_for_turn()
    return read_response(session.post(BLUEBOOK_URL, data=fields, timeout=60))


def search_faculty(
    session: requests.Session, home: BeautifulSoup, name: str
) -> BeautifulSoup:
    changes: dict[str, str] = {SEARCH_TYPE: "FACULTY", FACULTY_BOX: name}
    results: BeautifulSoup = click(session, home, SEARCH_BTN, changes)
    # without this, a search that didn't go through looks like a professor with no rows
    if not is_chosen(results, SEARCH_TYPE, "FACULTY"):
        raise ValueError("Bluebook didn't run the search")
    return results


def click_past_courses(
    session: requests.Session, page: BeautifulSoup
) -> BeautifulSoup:
    # the button isn't there when the search finds nobody
    if is_chosen(page, WHICH_COURSES, "PAST") is not False:
        return page
    # "$2" is the PAST button. The others are CURRENT ($0), ALL ($1) and FUTURE ($3)
    return click(session, page, WHICH_COURSES + "$2", {WHICH_COURSES: "PAST"})


def read_number(page: BeautifulSoup, name: str) -> int:
    """One of the numbers the page keeps hidden, like how many rows the search found."""
    return int(str(must_find(page, "input", attrs={"name": name}).get("value") or 0))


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


def read_cell(row: Tag, column: str) -> str:
    return clean(must_find(row, "td", style=column).getText())


def read_rows(page: BeautifulSoup, data: Professors) -> set[RowKey]:
    keys: set[RowKey] = set()

    for row in page.find_all(class_=TABLE_ROW):
        professor_name: str = read_cell(row, PROFESSOR_NAME)
        semester: str = term_parser(read_cell(row, SEMESTER))
        course_id, section = read_cell(row, COURSE_ID).split(".", 1)
        course_name: str = read_cell(row, COURSE_NAME)
        instructor_evaluation: float | None = read_score(
            read_cell(row, INSTRUCTOR_EVALUATION)
        )
        course_evaluation: float | None = read_score(
            read_cell(row, COURSE_EVALUATION)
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


def page_through(
    session: requests.Session,
    page: BeautifulSoup,
    data: Professors,
    verbose: bool = False,
) -> set[RowKey]:
    seen: set[RowKey] = set()
    last_page: int = 0
    while True:
        seen |= read_rows(page, data)
        current_page: int = read_number(page, CURRENT_PAGE)
        total_pages: int = read_number(page, LAST_PAGE)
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
        page = click(session, page, NEXT_BTN)


def scrape_professor(
    session: requests.Session,
    home: BeautifulSoup,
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
        page: BeautifulSoup = search_faculty(session, home, professor)
        page = click_past_courses(session, page)
        expected: int = read_number(page, TOTAL_ROWS)
        seen |= page_through(session, page, data, verbose)
        if expected and not seen:
            raise ValueError(f"Bluebook has {expected} rows, but none could be read")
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

    if stopped is None:
        raise RuntimeError("init_worker has to run before scrape_data_chunk")

    try:
        session, home = open_bluebook()
        for professor in professors:
            complete: bool = True  # a professor that fails goes in failed, not short
            try:
                complete = scrape_professor(session, home, data, professor)
            except (requests.RequestException, ValueError) as error:
                if is_refusal(error):
                    raise
                print(
                    f"[worker {worker_id}] {professor} failed ({error}), retrying once"
                )
                session, home = open_bluebook()
                try:
                    complete = scrape_professor(session, home, data, professor)
                # A page that's missing something twice has changed: that error stops the run
                except requests.RequestException as second_error:
                    if is_refusal(second_error):
                        raise
                    failed.append(professor)

            if not complete:
                short.append(professor)
            report_progress(total)
    except Stopped:
        pass
    except Exception:
        # Bluebook refused, can't be reached, or changed its page. Nobody asks it again, and
        # nothing is saved
        stopped.value = 1
        raise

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


def keep_old_terms(data: Professors, saved: Professors) -> None:
    """Adds the saved sections from terms Bluebook doesn't list anymore. It drops its oldest
    term when a new one comes in, and that term's scores can't be collected again."""
    listed: set[str] = set()
    for professor in data.values():
        for course in professor["courses"].values():
            listed |= {s["term"] for s in course["sections"]}

    old: Professors = {}
    for name, professor in saved.items():
        for course_id, course in professor["courses"].items():
            sections = [s for s in course["sections"] if s["term"] not in listed]
            if sections:
                courses = old.setdefault(name, {"courses": {}})["courses"]
                courses[course_id] = {"title": course["title"], "sections": sections}
    merge(data, old)


def collect_bluebook(workers: int = 4) -> None:
    # the professors to search are the ones in the grade data, so that file comes first
    with open(RAW_DIR / "grade_distribution_data.json") as f:
        professor_list: list[str] = list(json.load(f))

    # worker 1 gets professors 1, 5, 9..., worker 2 gets 2, 6, 10..., and so on
    data_chunks: list[list[str]] = [professor_list[i::workers] for i in range(workers)]
    total: int = len(professor_list)
    counter: Synchronized = Value("i", 0)
    data: Professors = {}
    failed: list[str] = []
    short: list[str] = []
    start: float = time.time()
    stop: Synchronized = Value("i", 0)

    with ProcessPoolExecutor(
        max_workers=workers, initializer=init_worker, initargs=(counter, start, stop)
    ) as pool:
        for chunk_data, chunk_failed, chunk_short in pool.map(
            scrape_data_chunk, range(1, workers + 1), data_chunks, [total] * workers
        ):
            merge(data, chunk_data)
            failed += chunk_failed
            short += chunk_short

    if not data:
        raise ValueError("Bluebook found nobody, so nothing was saved")

    # nothing is saved until here: a run that is stopped early keeps nothing
    saved_file: Path = RAW_DIR / BLUEBOOK_FILE
    if saved_file.exists():
        keep_old_terms(data, json.loads(saved_file.read_text()))
    save(data, BLUEBOOK_FILE)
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
    session, home = open_bluebook()
    for name in names:
        start: float = time.time()
        print(f"{name}:")
        scrape_professor(session, home, data, name, verbose=True)
        print(f"  took {time.time() - start:.1f}s")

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
