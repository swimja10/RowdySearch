"""Merges the four collected sources into data/professors.json, which the extension and the site read.

    python3 pipeline/combine_data.py

It reads what run_collectors.py saved in data/raw_data/, one source after another:
  1. The grade spreadsheets: every graded section, and nearly every professor.
  2. Bluebook: each section's evaluations, and sections the spreadsheets don't have.
  3. Simple Syllabus: each section's syllabus, and sections in terms too new to have grades.
  4. Rate My Professors: each professor's ratings and reviews.

It also writes data/same_name_report.md, the names that may be two professors (see same_names.py).
"""

import base64
import json
import re
import time
from collections import Counter, defaultdict
from collections.abc import Iterator
from pathlib import Path
from typing import Any, NamedTuple, TypedDict

from course_titles import TitleSources, full_titles
from collectors.common_format import RAW_DIR, term_key
from departments import SHARED_UNITS, is_department, written_out
from professor_names import MatchKey, display_name, match_key
from same_names import Collected, SameName, write_report

DATA_DIR = Path(__file__).resolve().parents[1] / "data"
PROFESSORS_FILE = DATA_DIR / "professors.json"
# Names confirmed to be two different professors, written down by hand. See same_names.py.
SPLITS_FILE = DATA_DIR / "professor_splits.json"
REPORT_FILE = DATA_DIR / "same_name_report.md"

# Courses UTSA gave a new number, old to new. Their old sections are filed under the new one.
RENUMBERED = {"CS 1714": "CS 2713"}

# A name that is two people: {display name: {each person's name: [their departments]}}.
Splits = dict[str, dict[str, list[str]]]


class SectionKey(NamedTuple):
    """What tells one section from every other, in every source that has sections."""

    course: str  # "CS 2123"
    term: str  # "Fall 2025"
    section: str  # "001"


class Section(TypedDict):
    """A section as professors.json has it. What no source had for it stays None."""

    section: str
    title: str
    syllabusCode: str | None
    grades: dict[str, int] | None  # grade -> how many students got it
    instructorEvaluation: float | None
    courseEvaluation: float | None


class Course(TypedDict):
    """A professor's course, before sorted_output adds its courseName."""

    semesters: dict[str, list[Section]]  # term -> the professor's sections that term


class Professor(TypedDict):
    """A professor, before sorted_output adds their department."""

    courses: dict[str, Course]
    rmp: list[dict[str, Any]]  # their Rate My Professors profiles


def read_json(path: Path) -> Any:
    with open(path, encoding="utf-8") as file:
        return json.load(file)


def load_collected(file_name: str) -> Collected:
    return read_json(RAW_DIR / file_name)


def load_splits() -> Splits:
    return read_json(SPLITS_FILE) if SPLITS_FILE.exists() else {}


def current_code(course: str) -> str:
    """The course's code today: "CS 1714" -> "CS 2713"."""
    return RENUMBERED.get(course, course)


def former_codes(course: str, description: str) -> list[str]:
    """The codes a course had before, from the "Formerly" notes in its catalog description:
    "(Formerly CS 1723 and CS 2124. Credit can only ...)" -> ["CS 1723", "CS 2124"].

    Only "Formerly" with a capital starts the course's own note. In lower case it's about
    another course: "Prerequisite: CS 3843 (formerly CS 3844)".
    """
    old_codes: list[str] = []
    # A note ends with its sentence. The next sentence often lists the same codes again.
    for note in re.findall(r"Formerly ([^.);]*)", description):
        # An old title, one topic of a topics course, and a range like "EES 5971-3" don't
        # say which code this course had.
        if "titled" in note.lower() or "Topic" in note or re.search(r"\d{4}-\d", note):
            continue
        for code in re.findall(r"\b[A-Z]{2,4} \d{4}\b", note):
            if code != course and code not in old_codes:
                old_codes.append(code)
    return old_codes


def split_cross_listed(course: str, section: str) -> list[tuple[str, str]]:
    """A cross-listed class as its separate courses: "AAS/AMS 2013/2043" with section "001/002"
    -> [("AAS 2013", "001"), ("AMS 2043", "002")]. When the parts don't line up, it's kept whole.
    """
    subject_part, number_part = course.split(" ", 1)
    subjects = subject_part.split("/")
    numbers = number_part.split("/")
    sections = section.split("/")
    if not len(subjects) == len(numbers) == len(sections):
        return [(course, section)]
    return [
        (f"{subject} {number}", one_section)
        for subject, number, one_section in zip(subjects, numbers, sections)
    ]


def split_cross_listed_title(title: str, course_count: int) -> list[str]:
    """A cross-listed class's title for each of its courses.

    Simple Syllabus lists the titles together: "Introduction to African American Studies ;
    Approaches to American Culture" for AAS/AMS 2013/2043. Each course gets its own title from
    the list. When the list doesn't line up with the courses, each one keeps the whole list,
    unless it is one title repeated.
    """
    titles = [part.strip() for part in title.split(";")]
    if len(titles) == course_count:
        return titles
    if len(set(titles)) == 1:
        return titles[:1] * course_count
    return [title] * course_count


def sections_of(
    info: dict[str, Any],
) -> Iterator[tuple[str, dict[str, Any], dict[str, Any]]]:
    """One professor's sections in the grade or Bluebook file, as (course code, course, section)."""
    for raw_course, course in info["courses"].items():
        for section in course["sections"]:
            yield current_code(raw_course), course, section


def syllabus_rows(instructor: dict[str, Any]) -> list[tuple[SectionKey, str, str]]:
    """One Simple Syllabus instructor's syllabi as (section, title, syllabus code), with a row
    for each course of a cross-listed class."""
    rows = []
    for raw_course, course in instructor["courses"].items():
        for posted in course["sections"]:
            cross_listed = split_cross_listed(raw_course, posted["section"])
            titles = split_cross_listed_title(course["title"], len(cross_listed))
            for (one_course, one_section), title in zip(cross_listed, titles):
                key = SectionKey(current_code(one_course), posted["term"], one_section)
                rows.append((key, title, posted["syllabusCode"]))
    return rows


def terms_with_grades(grades: Collected) -> set[str]:
    return {
        section["term"]
        for info in grades.values()
        for _, _, section in sections_of(info)
    }


def rmp_id(base64_id: str) -> int:
    """The number in a professor's Rate My Professors address. Their data has it in base64,
    as "Teacher-2816744"."""
    return int(base64.b64decode(base64_id).decode().split("-")[1])


def rmp_profile(base64_id: str, profile: dict[str, Any]) -> dict[str, Any]:
    """The parts of a Rate My Professors profile that professors.json keeps."""
    return {
        "rmpId": rmp_id(base64_id),
        "department": profile["department"],
        "avgRating": profile["avgRating"],
        "avgDifficulty": profile["avgDifficulty"],
        "wouldTakeAgainPercent": profile["wouldTakeAgainPercent"],
        "recentReviews": profile["recentReviews"],
    }


def reviewed_numbers(profile: dict[str, Any]) -> set[str]:
    """The four-digit course numbers in a profile's reviews."""
    return {
        number
        for review in profile["recentReviews"]
        for number in re.findall(r"\d{4}", review["course"])
    }


def taught_numbers(professor: Professor) -> set[str]:
    return {course.split()[-1] for course in professor["courses"]}


def teaches_in(professor: Professor, subject: str) -> bool:
    return any(course.split()[0] == subject for course in professor["courses"])


def reviews_their_courses(profile: dict[str, Any], professor: Professor) -> bool:
    """True when a profile has a review for a course number this professor teaches."""
    return bool(reviewed_numbers(profile) & taught_numbers(professor))


def newest_title(semesters: dict[str, list[Section]]) -> str:
    """The course's name in the newest semester it was taught. Courses get renamed: CS 2713 was
    "Computer Programming II" back when its sections were CS 1714."""
    newest_sections = list(semesters.values())[-1]
    return newest_sections[0]["title"]


def main_department(sections: list[tuple[str, str]]) -> str | None:
    """The department a professor is in now, from their graded sections as (term, department).

    It's the one with the most of their sections in the newest semester they taught in a
    department of their own. Departments get renamed and moved between colleges, so older
    semesters can say something else. A shared unit only counts when they teach nowhere else.
    None when they have no graded sections in any department.
    """
    in_own_department = [
        (term, department)
        for term, department in sections
        if is_department(department) and department not in SHARED_UNITS
    ]
    in_shared_unit = [
        (term, department)
        for term, department in sections
        if department in SHARED_UNITS
    ]
    taught = in_own_department or in_shared_unit
    if not taught:
        return None

    newest_term = max((term for term, _ in taught), key=term_key)
    counts = Counter(department for term, department in taught if term == newest_term)
    # The most sections, and the first in the alphabet when two tie, so it's the same every run.
    department = min(counts, key=lambda each: (-counts[each], each))
    return written_out(department)


def people_by_department(name: str, people: dict[str, list[str]]) -> dict[str, str]:
    """Who a split name's sections belong to: {department: the person's name}."""
    by_department: dict[str, str] = {}
    for person, departments in people.items():
        for department in departments:
            if department in by_department:
                raise ValueError(
                    f"{SPLITS_FILE.name}: {department} is listed under two people for {name}."
                )
            by_department[department] = person
    return by_department


def person_teaching(department: str, by_department: dict[str, str], name: str) -> str:
    """Which person of a split name a section in this department belongs to."""
    if department not in by_department:
        raise ValueError(
            f"{SPLITS_FILE.name}: {name} has a section in {department}, "
            "which isn't listed under either person."
        )
    return by_department[department]


class Combiner:
    """Builds every professor's courses and sections, one source at a time. Grades go in first."""

    def __init__(self, splits: Splits | None = None):
        self.splits = splits or {}
        self.professors: dict[str, Professor] = {}  # by display name
        # match key -> the display names of the professors it matches
        self.names: dict[MatchKey | None, list[str]] = {}
        self.sections: dict[SectionKey, Section] = {}
        # section -> the display name of the professor who teaches it
        self.owners: dict[SectionKey, str] = {}
        # display name -> (term, department) of each graded section, for choosing their department
        self.departments: dict[str, list[tuple[str, str]]] = defaultdict(list)
        # course -> {title: how many sections had it, by source}, for choosing each title's full version
        self.titles: dict[str, dict[str, TitleSources]] = defaultdict(
            lambda: defaultdict(Counter)
        )

    def add_professor(self, name: str, display: str | None = None) -> str:
        display = display or display_name(name)
        if display not in self.professors:
            self.professors[display] = {"courses": {}, "rmp": []}
            self.names.setdefault(match_key(name), []).append(display)
        return display

    def find_professor(self, name: str, course: str | None = None) -> str:
        """The professor a name from another source belongs to, added if nobody has it yet.

        Several professors can share a first and last name (a name that was split, or "Carlos
        Rodriguez" and "Carlos Montoya Rodriguez"). Take the one who teaches this course, then
        the one who teaches in its subject, then the first.
        """
        matches = self.names.get(match_key(name))
        if not matches:
            return self.add_professor(name)
        if len(matches) == 1 or course is None:
            return matches[0]

        subject = course.split()[0]
        teaches_course = [
            match for match in matches if course in self.professors[match]["courses"]
        ]
        teaches_subject = [
            match for match in matches if teaches_in(self.professors[match], subject)
        ]
        return (teaches_course or teaches_subject or matches)[0]

    def add_section(self, professor: str, key: SectionKey, title: str) -> Section:
        """The section with this key. It's made, under this professor, if no source had it yet."""
        if key not in self.sections:
            courses = self.professors[professor]["courses"]
            semesters = courses.setdefault(key.course, {"semesters": {}})["semesters"]
            section: Section = {
                "section": key.section,
                "title": title,  # Topics courses (like ARC 3433) have a different one per section.
                "syllabusCode": None,
                "grades": None,
                "instructorEvaluation": None,
                "courseEvaluation": None,
            }
            semesters.setdefault(key.term, []).append(section)
            self.sections[key] = section
            self.owners[key] = professor
        return self.sections[key]

    def count_title(self, course: str, title: str, source: str) -> None:
        self.titles[course][title][source] += 1

    def add_grades(self, grades: Collected) -> None:
        unknown = set(self.splits) - {display_name(name) for name in grades}
        if unknown:
            raise ValueError(
                f"{SPLITS_FILE.name}: nobody in the grade data is named {sorted(unknown)}."
            )

        for name, info in grades.items():
            display = display_name(name)
            # A name that's two people: each section goes to whoever its department belongs to.
            people = self.splits.get(display)
            by_department = people_by_department(display, people) if people else None
            if by_department is None:
                self.add_professor(name)

            for code, course, graded in sections_of(info):
                professor = display
                if by_department is not None:
                    person = person_teaching(
                        graded["department"], by_department, display
                    )
                    professor = self.add_professor(name, person)

                key = SectionKey(code, graded["term"], graded["section"])
                section = self.add_section(professor, key, course["title"])
                section["grades"] = graded["grades"]
                self.departments[professor].append(
                    (graded["term"], graded["department"])
                )
                self.count_title(code, course["title"], "grades")

    def add_bluebook(self, bluebook: Collected) -> None:
        for name, info in bluebook.items():
            for code, course, evaluated in sections_of(info):
                key = SectionKey(code, evaluated["term"], evaluated["section"])
                if key not in self.sections:
                    self.add_section(
                        self.find_professor(name, code), key, course["title"]
                    )
                section = self.sections[key]
                section["instructorEvaluation"] = evaluated["instructorEvaluation"]
                section["courseEvaluation"] = evaluated["courseEvaluation"]
                self.count_title(code, course["title"], "bluebook")

    def add_syllabi(self, syllabi: Collected, graded_terms: set[str]) -> None:
        for instructor in syllabi.values():
            rows = syllabus_rows(instructor)
            # Whoever already has the most of these sections is taken to be this instructor.
            known = Counter(
                self.owners[key] for key, _, _ in rows if key in self.owners
            )
            professor = known.most_common(1)[0][0] if known else None

            for key, title, syllabus_code in rows:
                self.count_title(key.course, title, "syllabus")
                if key not in self.sections:
                    # A syllabus only makes a new section in a term that has no grades yet.
                    if key.term in graded_terms:
                        continue
                    professor = professor or self.find_professor(
                        instructor["name"], key.course
                    )
                    self.add_section(professor, key, title)
                section = self.sections[key]
                if section["syllabusCode"] is None:
                    section["syllabusCode"] = syllabus_code

    def add_rmp(self, ratings: Collected) -> None:
        for base64_id, profile in ratings.items():
            candidates = self.names.get(match_key(profile["name"]), [])
            # Several professors have the name: the profile goes to those it has a review for.
            if len(candidates) > 1:
                candidates = [
                    name
                    for name in candidates
                    if reviews_their_courses(profile, self.professors[name])
                ]
            for name in candidates:
                self.professors[name]["rmp"].append(rmp_profile(base64_id, profile))

        # A professor has several profiles: keep those with a review for their courses, if any do.
        for professor in self.professors.values():
            if len(professor["rmp"]) > 1:
                theirs = [
                    profile
                    for profile in professor["rmp"]
                    if reviews_their_courses(profile, professor)
                ]
                if theirs:
                    professor["rmp"] = theirs

    def use_full_titles(self) -> int:
        """Every section's title becomes its full version: "Quantitative Analysis for Acc" becomes
        "Quantitative Analysis for Accountants". Returns how many sections changed."""
        changed = 0
        full = {course: full_titles(titles) for course, titles in self.titles.items()}
        for key, section in self.sections.items():
            title = full[key.course].get(section["title"], section["title"])
            changed += title != section["title"]
            section["title"] = title
        return changed

    def sorted_output(self) -> dict[str, dict[str, Any]]:
        """Every professor as professors.json has them, with semesters oldest first and each
        semester's sections in order."""
        output = {}
        for name, professor in self.professors.items():
            courses = {}
            for code, course in professor["courses"].items():
                semesters = {
                    term: sorted(
                        course["semesters"][term],
                        key=lambda section: section["section"],
                    )
                    for term in sorted(course["semesters"], key=term_key)
                }
                courses[code] = {
                    "courseName": newest_title(semesters),
                    "semesters": semesters,
                }
            output[name] = {
                "department": main_department(self.departments[name]),
                "courses": courses,
                "rmp": professor["rmp"],
            }
        return output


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


def combine_data() -> None:
    start = time.perf_counter()

    grades = load_collected("grade_distribution_data.json")
    bluebook = load_collected("bluebook_data.json")
    syllabi = load_collected("simple_syllabus_data.json")
    splits = load_splits()

    combiner = Combiner(splits)
    combiner.add_grades(grades)
    combiner.add_bluebook(bluebook)
    combiner.add_syllabi(syllabi, terms_with_grades(grades))
    combiner.add_rmp(load_collected("rmp_data.json"))
    titles_changed = combiner.use_full_titles()
    professors = combiner.sorted_output()

    with open(PROFESSORS_FILE, "w", encoding="utf-8") as file:
        json.dump(professors, file, separators=(",", ":"), ensure_ascii=False)
    same_names = write_report(REPORT_FILE, grades, bluebook, syllabi, splits)

    print_summary(professors, combiner, titles_changed, same_names)
    print(f"Took {time.perf_counter() - start:.1f}s")


if __name__ == "__main__":
    combine_data()
