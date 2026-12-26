"""Merges the four collected sources into data/professors.json, which the extension and the site read.
It also writes data/combined_data.json: the professors, with the catalog's courses and colleges.
A course the catalog doesn't list is only in that file if it was taught recently. A course's title
is in the course list, so a professor's course has no courseName there.

    python3 pipeline/combine_data.py

It reads what run_collectors.py saved in data/raw_data/, one source after another:
  1. The grade spreadsheets: every graded section, and nearly every professor.
  2. Bluebook: each section's evaluations, and sections the spreadsheets don't have.
  3. Simple Syllabus: each section's syllabus, and sections in terms too new to have grades.
  4. Rate My Professors: each professor's ratings and reviews.

Every section is filed under its course's code today. The catalog's "Formerly" notes and
old_codes.py say which codes changed. The codes nobody has settled yet are printed at the end.

It also writes data/same_name_report.md, the names that may be two professors (see same_names.py).

It matches each professor to their entry in the college directories and on the faculty pages (see
match_people.py). That gives combined_data.json their college, department and titles. The ones it
isn't sure about are in data/unsure_matches.md.

The syllabi whose emails it still needs are in data/syllabi_to_read.json. collectors/syllabus_emails.py
reads those, and then this has to run again.
"""

import json
import time
from pathlib import Path
from typing import Any

from collectors.common_format import RAW_DIR
from combine.build_professors import Combiner, terms_with_grades
from combine.catalog_courses import (
    check_courses_listed,
    get_colleges,
    get_courses,
    get_moved_codes,
    unlisted_courses,
    without_courses,
)
from combine.course_titles import with_catalog_titles
from combine.files import (
    COMBINED_FILE,
    PROFESSORS_FILE,
    REPORT_FILE,
    SPLITS_FILE,
    SYLLABUS_EMAILS_FILE,
    TO_READ_FILE,
    UNSURE_FILE,
)
from combine.match_people import (
    Matcher,
    directory_people,
    faculty_people,
    write_unsure_report,
)
from combine.professor_homes import catalog_places, with_homes_and_titles
from combine.same_names import write_report
from combine.schemas import Collected, Splits
from combine.summary import print_catalog, print_homes, print_matches, print_summary


def read_json(path: Path) -> Any:
    with open(path, encoding="utf-8") as file:
        return json.load(file)


def load_collected(file_name: str) -> Collected:
    return read_json(RAW_DIR / file_name)


def load_splits() -> Splits:
    return read_json(SPLITS_FILE) if SPLITS_FILE.exists() else {}


def combine_data() -> None:
    start = time.perf_counter()

    grades = load_collected("grade_distribution_data.json")
    bluebook = load_collected("bluebook_data.json")
    syllabi = load_collected("simple_syllabus_data.json")
    catalog = load_collected("catalog_data.json")
    splits = load_splits()
    syllabus_emails = (
        read_json(SYLLABUS_EMAILS_FILE) if SYLLABUS_EMAILS_FILE.exists() else {}
    )

    combiner = Combiner(splits, catalog)
    combiner.add_grades(grades)
    combiner.add_bluebook(bluebook)
    combiner.add_syllabi(syllabi, terms_with_grades(grades), syllabus_emails)
    combiner.add_rmp(load_collected("rmp_data.json"))
    titles_changed = combiner.use_full_titles()
    professors = combiner.sorted_output()
    colleges = get_colleges(catalog)
    courses = get_courses(catalog, combiner.codes, get_moved_codes(combiner))

    with open(PROFESSORS_FILE, "w", encoding="utf-8") as file:
        json.dump(professors, file, separators=(",", ":"), ensure_ascii=False)

    kept, removed = unlisted_courses(professors, courses)
    all_courses = courses | kept
    # The professors as combined_data.json has them. professors.json is already written.
    combined_professors = without_courses(professors, removed)
    check_courses_listed(combined_professors, all_courses)
    combined_professors, catalog_titles = with_catalog_titles(
        combined_professors, all_courses
    )

    matcher = Matcher(combined_professors, combiner.names, all_courses, syllabus_emails)
    matches = matcher.match(
        directory_people(load_collected("directory_data.json")), faculty_people(catalog)
    )
    # Only the college, department and titles come from the matches. Emails stay out of the file.
    combined_professors, unknown = with_homes_and_titles(
        combined_professors, matches, catalog_places(catalog)
    )
    combined = {
        "colleges": colleges,
        "courses": all_courses,
        "professors": combined_professors,
    }
    with open(COMBINED_FILE, "w", encoding="utf-8") as file:
        json.dump(combined, file, separators=(",", ":"), ensure_ascii=False)
    same_names = write_report(REPORT_FILE, grades, bluebook, syllabi, splits)

    print_summary(professors, combiner, titles_changed, same_names)
    print_catalog(
        colleges,
        courses,
        kept=len(kept),
        removed=len(removed),
        professors_removed=len(professors) - len(combined_professors),
        catalog_titles=catalog_titles,
    )

    matches.to_read = sorted({*matches.to_read, *combiner.to_read})
    with open(TO_READ_FILE, "w", encoding="utf-8") as file:
        json.dump(matches.to_read, file)
    unsure = write_unsure_report(UNSURE_FILE, matches.unsure, matcher)
    print_matches(matches, unsure)
    print_homes(combined_professors, unknown)
    print(f"Took {time.perf_counter() - start:.1f}s")


if __name__ == "__main__":
    combine_data()
