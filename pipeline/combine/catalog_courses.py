"""Makes the lists of courses and colleges in combined_data.json.

Every course in the catalog is listed. A course the catalog doesn't have is only kept if it was
taught recently.
"""

from collections import Counter, defaultdict
from typing import Any

from collectors.common_format import term_key
from combine.build_professors import Combiner
from combine.course_codes import (
    CourseCodes,
    former_codes,
    former_titles,
    with_new_subject,
)
from combine.schemas import CatalogCourse, Collected, Section

# A course the catalog doesn't list is kept if it was taught in one of this many newest terms.
RECENT_TERMS = 3


def get_colleges(catalog: Collected) -> dict[str, dict[str, list[str]]]:
    """Each college with the names of its departments."""
    return {
        name: {"departments": list(college["departments"])}
        for name, college in catalog.items()
    }


def get_moved_codes(combiner: Combiner) -> dict[str, set[str]]:
    """Each course that has sections from an old code: {"FMS 2043": {"HUM 2043"}}."""
    moved: dict[str, set[str]] = defaultdict(set)
    for key in combiner.sections:
        for code in combiner.codes.current(key.course):
            if code != key.course:
                moved[code].add(key.course)
    return moved


def get_former_codes(
    code: str,
    catalog_code: str,
    description: str,
    codes: CourseCodes,
    moved: dict[str, set[str]],
) -> list[str]:
    """A course's old codes, matching where its old sections were filed."""
    old_codes = []
    for old_code in former_codes(code, description):
        current = codes.current(old_code)
        # MGT 4143's note names MS 4333 too, but MS 4333's sections were filed under SCM 4333.
        if current == [old_code] or code in current:
            old_codes.append(old_code)

    # The codes no note names: HUM 2043 for FMS 2043, and IS 5143 for ISC 5143.
    others = moved.get(code, set()) | {catalog_code}
    return old_codes + sorted(others - {code, *old_codes})


def get_courses(
    catalog: Collected, codes: CourseCodes, moved: dict[str, set[str]]
) -> dict[str, CatalogCourse]:
    """Every course in the catalog, by its code today."""
    courses: dict[str, CatalogCourse] = {}
    for college_name, college in catalog.items():
        # (department, its subjects). None is for the subjects the college lists itself.
        places = [(None, college["subjects"])]
        for department_name, department in college["departments"].items():
            places.append((department_name, department["subjects"]))

        for department_name, subjects in places:
            for subject in subjects.values():
                for catalog_code, course in subject["courses"].items():
                    code = with_new_subject(catalog_code)
                    if code not in courses:
                        courses[code] = {
                            "title": course["title"],
                            "subject": subject["name"],
                            "creditHours": course["credit_hours"],
                            "lectureHours": course["lecture_hours"],
                            "labHours": course["lab_hours"],
                            "transferNumber": course["transfer_number"],
                            "description": course["description"],
                            "formerTitles": former_titles(course["description"]),
                            "formerCodes": get_former_codes(
                                code, catalog_code, course["description"], codes, moved
                            ),
                            "homes": [],
                        }
                    courses[code]["homes"].append(
                        {"college": college_name, "department": department_name}
                    )
    return courses


def unlisted_title(sections: list[Section]) -> str:
    """The title of a course the catalog doesn't list, from its sections in its newest term."""
    titles = [section["title"] for section in sections]
    # "Music Studio Class: Voice" and "Music Studio Class: Piano" are both "Music Studio Class".
    if len(set(titles)) > 1:
        titles = [title.split(":")[0].strip() for title in titles]
    counts = Counter(titles)
    # The most sections, and the first in the alphabet when two tie, so it's the same every run.
    return min(counts, key=lambda title: (-counts[title], title))


def unlisted_courses(
    professors: dict[str, dict[str, Any]], courses: dict[str, CatalogCourse]
) -> tuple[dict[str, CatalogCourse], set[str]]:
    """The courses professors have that the catalog doesn't list: the ones to keep, with only a
    title, and the codes to remove. A course is kept if anybody taught it recently."""
    terms: set[str] = set()
    # course -> term -> its sections that term, from every professor
    unlisted: dict[str, dict[str, list[Section]]] = defaultdict(
        lambda: defaultdict(list)
    )
    for professor in professors.values():
        for code, course in professor["courses"].items():
            terms.update(course["semesters"])
            if code not in courses:
                for term, sections in course["semesters"].items():
                    unlisted[code][term].extend(sections)
    recent_terms = sorted(terms, key=term_key)[-RECENT_TERMS:]

    kept: dict[str, CatalogCourse] = {}
    removed: set[str] = set()
    for code, semesters in unlisted.items():
        newest_term = max(semesters, key=term_key)
        if newest_term in recent_terms:
            kept[code] = {
                "title": unlisted_title(semesters[newest_term]),
                "subject": None,
                "creditHours": None,
                "lectureHours": None,
                "labHours": None,
                "transferNumber": None,
                "description": None,
                "formerTitles": [],
                "formerCodes": [],
                "homes": [],
            }
        else:
            removed.add(code)
    return kept, removed


def without_courses(
    professors: dict[str, dict[str, Any]], removed: set[str]
) -> dict[str, dict[str, Any]]:
    """The professors without the removed courses. One with no course left is removed too."""
    output = {}
    for name, professor in professors.items():
        courses = {
            code: course
            for code, course in professor["courses"].items()
            if code not in removed
        }
        if courses:
            output[name] = {**professor, "courses": courses}
    return output


def check_courses_listed(
    professors: dict[str, dict[str, Any]], courses: dict[str, CatalogCourse]
) -> None:
    """Stops the run when a professor has a course that isn't in the course list."""
    taught = {code for each in professors.values() for code in each["courses"]}
    missing = taught - set(courses)
    if missing:
        raise ValueError(f"Not in the course list: {sorted(missing)}.")
