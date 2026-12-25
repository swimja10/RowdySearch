"""Finds names that may be two different professors, and writes them to data/same_name_report.md.

The grade spreadsheets only give "Last, First", so two professors with the same name arrive as
one. Nothing here splits anyone. It lists the names worth a look, with what points that way, until
a person writes the answer down: two people in data/professor_splits.json, and one person in
CHECKED_NAMES in matched_names.py.

Three things point to two people:
  1. They teach in two colleges with no subject or department in common.
  2. Bluebook has the name with two different middle names.
  3. Simple Syllabus has two instructors with the name.
None of them is proof. Most professors who teach in two colleges are one person with a joint
appointment, which is why a person has to decide.
"""

import json
from collections import Counter, defaultdict
from collections.abc import Iterable
from itertools import combinations
from pathlib import Path
from typing import Any, NamedTuple, TypedDict

from collectors.common_format import term_key
from combine.departments import is_department, written_out
from combine.matched_names import CHECKED_NAMES
from combine.professor_names import MatchKey, display_name, match_key, middle_names

# Sections here don't say what a professor's own field is, so they don't count as a second college.
SHARED_COLLEGES = {
    "University College",
    "Honors College",
    "Undetermined",
    "No College Identified",
}
# A college needs this many of a name's sections to count. One guest section isn't a second person.
SECTIONS_TO_COUNT = 3

REPORT_INTRODUCTION = [
    "# Names that may be two professors",
    "",
    "Made by `pipeline/combine_data.py`. Nothing here is split automatically.",
    "",
    "Each name below has at least one sign that it covers two people:",
    "",
    "1. They teach in two colleges with no subject or department in common.",
    "2. Bluebook has the name with two different middle names.",
    "3. Simple Syllabus has two instructors with the name.",
    "",
    "Most are one person. A professor with a joint appointment teaches in two colleges, and",
    "Simple Syllabus sometimes has the same person twice. Check before splitting anyone.",
    "",
    "To split a name, add it to `data/professor_splits.json` and run `pipeline/combine_data.py` again.",
    "Each person gets the departments whose sections are theirs, spelled as they are here.",
    "If it's one person, add the name to `CHECKED_NAMES` in `pipeline/combine/matched_names.py`.",
    "",
]

# What one collector saved. The grade and Bluebook files are keyed by professor name;
# Simple Syllabus and Rate My Professors by their own ids, with the name inside.
Collected = dict[str, Any]


class CollegeSections(TypedDict):
    """One name's graded sections in one college."""

    sections: int
    departments: dict[str, int]  # department -> how many of the sections
    subjects: set[str]
    terms: set[str]


class SyllabusInstructor(NamedTuple):
    id: str
    name: str
    subjects: list[str]


class SameName(TypedDict):
    """A name that may be two professors, and what points that way."""

    name: str
    clues: int  # how many of the three signs it has
    colleges: dict[str, CollegeSections]
    # Every department they have a section in, with how many.
    departments: dict[str, int]
    unrelated: list[str]  # the colleges that have nothing in common with another
    # Bluebook's spellings of the name, when their middle names differ.
    bluebook: list[str]
    # Simple Syllabus's instructors, when there are several.
    syllabus: list[SyllabusInstructor]
    shares_name_with: list[str]  # other professors with this first and last name


def is_shared(college: str, department: str) -> bool:
    return (
        college in SHARED_COLLEGES
        or department in SHARED_COLLEGES
        or not is_department(department)
    )


def colleges_taught_in(info: dict[str, Any]) -> dict[str, CollegeSections]:
    """One professor name's graded sections, by college: how many, in which departments, subjects, and terms."""
    colleges: dict[str, CollegeSections] = defaultdict(
        lambda: {
            "sections": 0,
            "departments": defaultdict(int),
            "subjects": set(),
            "terms": set(),
        }
    )
    for course, details in info["courses"].items():
        for section in details["sections"]:
            if is_shared(section["college"], section["department"]):
                continue
            college = colleges[section["college"]]
            college["sections"] += 1
            college["departments"][section["department"]] += 1
            college["subjects"].add(course.split()[0])
            college["terms"].add(section["term"])
    return {
        name: college
        for name, college in colleges.items()
        if college["sections"] >= SECTIONS_TO_COUNT
    }


def have_nothing_in_common(first: CollegeSections, second: CollegeSections) -> bool:
    shares_subject = bool(first["subjects"] & second["subjects"])
    shares_department = bool(set(first["departments"]) & set(second["departments"]))
    return not shares_subject and not shares_department


def unrelated_colleges(colleges: dict[str, CollegeSections]) -> list[str]:
    """The colleges that share no subject and no department with at least one of the others."""
    unrelated: set[str] = set()
    for first, second in combinations(colleges, 2):
        if have_nothing_in_common(colleges[first], colleges[second]):
            unrelated.update((first, second))
    return [college for college in colleges if college in unrelated]


def different_middle_names(names: list[str]) -> bool:
    """True when two of these names have middle names that start with different letters."""
    initials = {
        middle_names(name)[0][0].lower() for name in names if middle_names(name)
    }
    return len(initials) > 1


def term_range(terms: Iterable[str]) -> str:
    """The first and last of these terms ("Fall 2022 to Spring 2026"), or the only one."""
    ordered = sorted(terms, key=term_key)
    return ordered[0] if len(ordered) == 1 else f"{ordered[0]} to {ordered[-1]}"


def by_match_key(names: Iterable[str]) -> defaultdict[MatchKey | None, list[str]]:
    """Names grouped by what they're matched on, so every spelling of a name lands together."""
    grouped = defaultdict(list)
    for name in names:
        grouped[match_key(name)].append(name)
    return grouped


def syllabus_instructors_by_match_key(
    syllabi: Collected,
) -> defaultdict[MatchKey | None, list[SyllabusInstructor]]:
    grouped = defaultdict(list)
    for instructor_id, info in syllabi.items():
        subjects = sorted(
            {
                subject
                for course in info["courses"]
                for subject in course.split()[0].split("/")
            }
        )
        instructor = SyllabusInstructor(instructor_id, info["name"], subjects)
        grouped[match_key(info["name"])].append(instructor)
    return grouped


def sections_by_department(info: dict[str, Any]) -> dict[str, int]:
    """How many graded sections one professor name has in each department."""
    return dict(
        Counter(
            section["department"]
            for details in info["courses"].values()
            for section in details["sections"]
        )
    )


def find_same_names(
    grades: Collected, bluebook: Collected, syllabi: Collected
) -> list[SameName]:
    """Every name with at least one of the three clues, most clues first."""
    bluebook_names = by_match_key(bluebook)
    syllabus_instructors = syllabus_instructors_by_match_key(syllabi)
    grade_names = by_match_key(grades)

    found: list[SameName] = []
    for name, info in grades.items():
        key = match_key(name)
        shown = display_name(name)
        colleges = colleges_taught_in(info)
        unrelated = unrelated_colleges(colleges)
        in_bluebook = sorted(bluebook_names[key])
        in_syllabus = sorted(syllabus_instructors[key])

        has_two_middle_names = different_middle_names(in_bluebook)
        has_two_instructors = len(in_syllabus) > 1
        clues = sum([bool(unrelated), has_two_middle_names, has_two_instructors])
        if clues == 0:
            continue

        others = [display_name(other) for other in grade_names[key]]
        found.append(
            {
                "name": shown,
                "clues": clues,
                "colleges": colleges,
                "departments": sections_by_department(info),
                "unrelated": unrelated,
                "bluebook": in_bluebook if has_two_middle_names else [],
                "syllabus": in_syllabus if has_two_instructors else [],
                "shares_name_with": [other for other in others if other != shown],
            }
        )
    return sorted(found, key=lambda entry: (-entry["clues"], entry["name"]))


def suggested_split(entry: SameName) -> str:
    """What to paste into professor_splits.json to split a name by its colleges: a first guess."""
    people = {}
    for college in entry["unrelated"]:
        sections_in = entry["colleges"][college]["departments"]
        departments = sorted(
            sections_in, key=lambda department: -sections_in[department]
        )
        # Each person is named after their main department, written out. The list under them
        # keeps the spreadsheets' spelling, since that's what their sections say.
        people[f"{entry['name']} ({written_out(departments[0])})"] = departments
    return json.dumps({entry["name"]: people}, indent=2, ensure_ascii=False)


def split_advice(entry: SameName) -> list[str]:
    """The report's lines offering a starting point for splitting a name."""
    lines = [
        "",
        "If these are two people, a starting point for `professor_splits.json`:",
        "",
        "```json",
        suggested_split(entry),
        "```",
    ]
    suggested = {
        department
        for college in entry["unrelated"]
        for department in entry["colleges"][college]["departments"]
    }
    left_over = [
        f"{department} ({count})"
        for department, count in sorted(entry["departments"].items())
        if department not in suggested
    ]
    if left_over:
        still_to_place = ", ".join(left_over)
        lines += [
            "",
            f"Every department has to go to one of them. Still to place: {still_to_place}.",
        ]
    return lines


def college_line(college: str, taught: CollegeSections, is_unrelated: bool) -> str:
    departments = ", ".join(sorted(taught["departments"]))
    subjects = ", ".join(sorted(taught["subjects"]))
    mark = " **(nothing in common with another)**" if is_unrelated else ""
    return (
        f"- {college}: {taught['sections']} sections in {departments} ({subjects}), "
        f"{term_range(taught['terms'])}{mark}"
    )


def instructor_text(instructor: SyllabusInstructor) -> str:
    subjects = ", ".join(instructor.subjects) or "no courses"
    return f"{instructor.name} (id {instructor.id[:8]}, {subjects})"


def name_lines(entry: SameName) -> list[str]:
    """The report's lines for one name."""
    lines = [
        f"## {entry['name']}",
        "",
        f"{entry['clues']} of 3 signs.",
        "",
    ]
    most_sections_first = sorted(
        entry["colleges"].items(), key=lambda item: -item[1]["sections"]
    )
    for college, taught in most_sections_first:
        lines.append(college_line(college, taught, college in entry["unrelated"]))

    if entry["bluebook"]:
        spellings = "; ".join(f'"{name}"' for name in entry["bluebook"])
        lines.append(f"- Bluebook has: {spellings}")
    if entry["syllabus"]:
        instructors = "; ".join(
            instructor_text(instructor) for instructor in entry["syllabus"]
        )
        lines.append(
            f"- Simple Syllabus has {len(entry['syllabus'])} instructors: {instructors}"
        )
    if entry["shares_name_with"]:
        others = ", ".join(entry["shares_name_with"])
        lines.append(f"- The same first and last name as: {others}")

    if entry["unrelated"]:
        lines += split_advice(entry)
    lines.append("")
    return lines


def write_report(
    path: Path,
    grades: Collected,
    bluebook: Collected,
    syllabi: Collected,
    splits: dict[str, Any],
) -> list[SameName]:
    """Writes the names nobody has settled yet, and returns them."""
    found = [
        entry
        for entry in find_same_names(grades, bluebook, syllabi)
        if entry["name"] not in splits and entry["name"] not in CHECKED_NAMES
    ]

    lines = [
        *REPORT_INTRODUCTION,
        f"{len(found)} names.",
        "",
    ]
    for entry in found:
        lines += name_lines(entry)

    path.write_text("\n".join(lines), encoding="utf-8")
    return found
