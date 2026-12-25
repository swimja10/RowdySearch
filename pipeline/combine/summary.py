"""Prints what a run of combine_data.py found, and what a person still has to settle."""

from typing import Any

from combine.build_professors import Combiner
from combine.files import DATA_DIR, REPORT_FILE, UNSURE_FILE
from combine.match_people import Matches
from combine.same_names import SameName
from combine.schemas import CatalogCourse


def print_summary(
    professors: dict[str, dict[str, Any]],
    combiner: Combiner,
    titles_changed: int,
    same_names: list[SameName],
) -> None:
    sections = combiner.sections.values()
    people = professors.values()
    with_grades = sum(section["grades"] is not None for section in sections)
    with_evaluations = sum(
        section["instructorEvaluation"] is not None for section in sections
    )
    with_syllabus = sum(section["syllabusCode"] is not None for section in sections)
    with_rmp = sum(bool(professor["rmp"]) for professor in people)
    with_department = sum(professor["department"] is not None for professor in people)

    print(f"{len(professors)} professors | {len(sections)} sections")
    print(
        f"grades: {with_grades} | evaluations: {with_evaluations} | "
        f"syllabi: {with_syllabus} | RMP: {with_rmp} professors"
    )
    print(
        f"departments: {with_department} professors | "
        f"full titles: {titles_changed} sections | split names: {len(combiner.splits)}"
    )
    report = REPORT_FILE.relative_to(DATA_DIR.parent)
    print(f"{len(same_names)} names may be two professors: see {report}")

    moved = [
        key.course for key, section in combiner.sections.items() if "oldCode" in section
    ]
    print(f"new course codes: {len(set(moved))} courses, {len(moved)} sections")
    unsettled = combiner.unsettled_codes()
    print(f"{len(unsettled)} course codes to settle in pipeline/combine/old_codes.py")
    for line in unsettled:
        print(f"  {line}")


def print_catalog(
    colleges: dict[str, dict[str, list[str]]],
    courses: dict[str, CatalogCourse],
    kept: int,
    removed: int,
    professors_removed: int,
    catalog_titles: int,
) -> None:
    """`courses` is the catalog's own. `kept` and `removed` count the ones it doesn't list."""
    departments = sum(len(college["departments"]) for college in colleges.values())
    homes = [course["homes"] for course in courses.values()]
    no_department = sum(
        all(home["department"] is None for home in each) for each in homes
    )
    two_homes = sum(len(each) > 1 for each in homes)
    with_old_codes = sum(bool(course["formerCodes"]) for course in courses.values())
    print(f"catalog: {len(colleges)} colleges | {departments} departments")
    print(
        f"catalog courses: {len(courses)} | no department: {no_department} | "
        f"two homes: {two_homes} | with old codes: {with_old_codes}"
    )
    print(
        f"not in the catalog: {kept} courses kept, {removed} removed | "
        f"{professors_removed} professors removed"
    )
    with_old_titles = sum(bool(course["formerTitles"]) for course in courses.values())
    print(
        f"catalog titles: {catalog_titles} sections | with old titles: {with_old_titles} courses"
    )


def print_matches(matches: Matches, unsure: int) -> None:
    for source, counts in matches.counts.items():
        print(
            f"{source}: {counts['matched']} people matched a professor | "
            f"{counts['unsure']} share a name | {counts['nobody']} matched nobody"
        )
    either = set(matches.directory) | set(matches.faculty)
    report = UNSURE_FILE.relative_to(DATA_DIR.parent)
    print(f"{len(either)} professors matched | {unsure} to settle: see {report}")
    if matches.to_read:
        print(
            f"{len(matches.to_read)} syllabi to read: run collectors.syllabus_emails, "
            "then this again"
        )


def print_homes(professors: dict[str, dict[str, Any]], unknown: list[str]) -> None:
    people = professors.values()
    with_department = sum(person["department"] is not None for person in people)
    with_college = sum(person["college"] is not None for person in people)
    with_titles = sum(bool(person["titles"]) for person in people)
    print(
        f"professors with a department: {with_department} | "
        f"only a college: {with_college - with_department} | "
        f"neither: {len(professors) - with_college} | with a title: {with_titles}"
    )
    print(
        f"{len(unknown)} department names to settle in pipeline/combine/departments.py"
    )
    for name in unknown:
        print(f"  {name}")
