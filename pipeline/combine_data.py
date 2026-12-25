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
"""

import base64
import json
import re
import time
from collections import Counter, defaultdict
from collections.abc import Iterator
from pathlib import Path
from typing import Any, NamedTuple, NotRequired, TypedDict

from combine.course_titles import (
    CUT_OFF_AT,
    TitleSources,
    abbreviates,
    full_titles,
    words,
)
from collectors.common_format import RAW_DIR, term_key
from combine.departments import (
    CATALOG_NAMES,
    NOT_IN_CATALOG,
    SHARED_UNITS,
    is_department,
    plain_name,
    written_out,
)
from combine.match_people import (
    Matcher,
    Matches,
    directory_people,
    faculty_people,
    write_unsure_report,
)
from combine.matched_names import SAME_PROFESSOR
from combine.old_codes import KEPT, MOVED, RENAMED_SUBJECTS
from combine.professor_names import MatchKey, display_name, match_key
from combine.same_names import Collected, SameName, write_report

DATA_DIR = Path(__file__).resolve().parents[1] / "data"
PROFESSORS_FILE = DATA_DIR / "professors.json"
COMBINED_FILE = DATA_DIR / "combined_data.json"
# Names confirmed to be two different professors, written down by hand. See same_names.py.
SPLITS_FILE = DATA_DIR / "professor_splits.json"
REPORT_FILE = DATA_DIR / "same_name_report.md"
UNSURE_FILE = DATA_DIR / "unsure_matches.md"
# What collectors/syllabus_emails.py reads, and what it saves.
TO_READ_FILE = DATA_DIR / "syllabi_to_read.json"
SYLLABUS_EMAILS_FILE = RAW_DIR / "syllabus_emails.json"

# A course the catalog doesn't list is kept if it was taught in one of this many newest terms.
RECENT_TERMS = 3

# A rank at the start of a title or after a comma or "and": "Associate Professor of Practice" or
# "Program Director, Associate Professor of Instruction", and not "Graham Weston Endowed Professor".
RANK = re.compile(
    r"(^|, | and )((Adjoint|Adjunct|Assistant|Associate|Asst|Clinical|Distinguished|Emeritus"
    r"|Research|Senior|Visiting) )*(Professor|Lecturer|Instructor)\b"
)

# A name that is two people: {display name: {each person's name: [their departments]}}.
Splits = dict[str, dict[str, list[str]]]


class SectionKey(NamedTuple):
    """What tells one section from every other, in every source that has sections.

    The course is the code it was taught under, even if that changed since. BIO 1033 is NDRB 1033
    now, and in Fall 2022 both had a section 001.
    """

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
    oldCode: NotRequired[
        str
    ]  # the code it was taught under, only when that changed since


class Course(TypedDict):
    """A professor's course, before sorted_output adds its courseName."""

    semesters: dict[str, list[Section]]  # term -> the professor's sections that term


class Professor(TypedDict):
    """A professor, before sorted_output adds their department."""

    courses: dict[str, Course]
    rmp: list[dict[str, Any]]  # their Rate My Professors profiles


class Home(TypedDict):
    """One place the catalog lists a course, or where a professor works."""

    college: str
    department: str | None  # None when it's only the college


class CatalogCourse(TypedDict):
    """A course as combined_data.json has it. What the catalog doesn't give stays None."""

    title: str
    subject: str | None  # "Computer Science"
    creditHours: int | None
    lectureHours: int | None
    labHours: int | None
    transferNumber: str | None  # the Texas common course number, "COSC 2336"
    description: str | None
    formerTitles: list[str]
    formerCodes: list[str]
    homes: list[Home]  # usually one, but DA 6213 is in two colleges


def read_json(path: Path) -> Any:
    with open(path, encoding="utf-8") as file:
        return json.load(file)


def load_collected(file_name: str) -> Collected:
    return read_json(RAW_DIR / file_name)


def load_splits() -> Splits:
    return read_json(SPLITS_FILE) if SPLITS_FILE.exists() else {}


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


def former_titles(description: str) -> list[str]:
    """The titles a course had before, from the notes in its catalog description:
    '(Formerly titled "Developmental Psychology.")' -> ["Developmental Psychology"]."""
    old_titles: list[str] = []
    # "Formally" is the catalog's own typo.
    for note in re.findall(
        r"(?:Formerly|Formally|Previously) [Tt]itled:? *(.*)", description
    ):
        # Most are in quotes, and a course can have two: "Title A" and "Title B".
        quoted = re.match(r'["“][^"”]+["”](?: and ["“][^"”]+["”])*', note)
        if quoted:
            titles = re.findall(r'["“]([^"”]+)["”]', quoted[0])
        else:
            titles = re.findall(r"^[^.)]+", note)
        old_titles += [title.strip(" .") for title in titles]
    return old_titles


def same_course_codes(course: str, description: str) -> set[str]:
    """The codes a catalog description says are the same course: "(Same as ME 3273.)" -> {"ME 3273"}.
    Sometimes it only says "Credit cannot be earned for both CME 2303 and CME 3303."."""
    notes = re.findall(r"(?:Same as|[Cc]redit can)[^.;)]*", description)
    return set(re.findall(r"\b[A-Z]{2,4} \d{4}\b", " ".join(notes))) - {course}


def with_new_subject(code: str) -> str:
    """The code with its subject's new name, if it got one: "IS 5143" -> "ISC 5143"."""
    subject, space, number = code.partition(" ")
    return RENAMED_SUBJECTS.get(subject, subject) + space + number


def catalog_courses(catalog: dict[str, Any]) -> Iterator[tuple[str, dict[str, Any]]]:
    """Every (code, course) in the catalog. Colleges have courses, and so do their departments."""
    for name, inside in catalog.items():
        if name == "courses":
            yield from inside.items()
        elif isinstance(inside, dict):
            yield from catalog_courses(inside)


class CourseCodes:
    """What a course's code is today, from old_codes.py and the catalog's "Formerly" notes."""

    def __init__(self, catalog: dict[str, Any]):
        self.titles: dict[str, str] = {}  # each course in the catalog -> its title
        # old code -> the courses whose notes name it
        self.named_by: dict[str, list[str]] = {}
        # code -> the courses that say they're the same course
        self.same_as: dict[str, set[str]] = defaultdict(set)
        for catalog_code, course in catalog_courses(catalog):
            code = with_new_subject(catalog_code)
            self.titles[code] = course["title"]
            for old_code in former_codes(code, course["description"] or ""):
                new_codes = self.named_by.setdefault(old_code, [])
                if code not in new_codes:  # Some courses are in the catalog twice.
                    new_codes.append(code)
            for same_code in same_course_codes(code, course["description"] or ""):
                self.same_as[same_code].add(code)

        # (old subject, new subject) -> how many courses are known to have moved between them
        self.subject_moves: Counter[tuple[str, str]] = Counter()
        for old_code in set(self.named_by) | set(MOVED):
            for new_code in self.current(old_code):
                if new_code != old_code:
                    self.subject_moves[old_code.split()[0], new_code.split()[0]] += 1

    def current(self, code: str) -> list[str]:
        """The course's code today: "BIO 1033" -> ["NDRB 1033"]. Two codes if it became two
        courses, and the same code if it didn't change or isn't settled yet."""
        if code in MOVED:
            return MOVED[code]
        if code in KEPT:
            return [code]
        if with_new_subject(code) != code:
            return [with_new_subject(code)]
        new_codes = self.named_by.get(code, [])
        # An old code the catalog still lists may be a course of its own, so a person decides.
        if len(new_codes) == 1 and code not in self.titles:
            return new_codes
        return [code]

    def could_be(self, code: str, titles: set[str]) -> list[str]:
        """The courses an unsettled code might be now, or [] when there's nothing to settle.
        `titles` are the ones its sections had."""
        if code in MOVED or code in KEPT or with_new_subject(code) != code:
            return []
        # A code that others moved to is a new one, even if the catalog doesn't have it yet.
        if any(code in new_codes for new_codes in MOVED.values()):
            return []
        new_codes = self.named_by.get(code, [])
        if new_codes:
            return new_codes if self.current(code) == [code] else []
        if code in self.titles:
            return []
        return [
            new_code
            for new_code in self.titles
            if self.looks_like(old_code=code, new_code=new_code, old_titles=titles)
        ]

    def looks_like(self, old_code: str, new_code: str, old_titles: set[str]) -> bool:
        """True when an old code may have become this catalog course, though no "Formerly" note
        says so."""
        # The new course's description says "Same as ME 3273".
        if new_code in self.same_as.get(old_code, set()):
            return True

        old_subject, _, old_number = old_code.partition(" ")
        new_subject, _, new_number = new_code.partition(" ")
        # HUM 4023 and FMS 4023: the same number, and other HUM courses moved to FMS. One other
        # course isn't enough, that can be a coincidence.
        if old_number == new_number:
            return self.subject_moves[old_subject, new_subject] >= 2

        # CS 6253 and CS 6273: the same title in the same subject. A graduate course (5000 and up)
        # often has the title of an undergraduate one, so those two aren't compared.
        same_level = (old_number >= "5000") == (new_number >= "5000")
        new_title = self.titles[new_code]
        return (
            old_subject == new_subject
            and same_level
            and any(
                words(title) == words(new_title) or abbreviates(title, new_title)
                for title in old_titles
            )
        )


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
    for code, course in info["courses"].items():
        for section in course["sections"]:
            yield code, course, section


def syllabus_rows(instructor: dict[str, Any]) -> list[tuple[SectionKey, str, str]]:
    """One Simple Syllabus instructor's syllabi as (section, title, syllabus code), with a row
    for each course of a cross-listed class."""
    rows = []
    for raw_course, course in instructor["courses"].items():
        for posted in course["sections"]:
            cross_listed = split_cross_listed(raw_course, posted["section"])
            titles = split_cross_listed_title(course["title"], len(cross_listed))
            for (one_course, one_section), title in zip(cross_listed, titles):
                key = SectionKey(one_course, posted["term"], one_section)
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
    """The numbers of a professor's courses, and the old ones: a review can still say CS 1714."""
    codes = set(professor["courses"])
    for course in professor["courses"].values():
        for sections in course["semesters"].values():
            codes |= {each["oldCode"] for each in sections if "oldCode" in each}
    return {code.split()[-1] for code in codes}


def teaches_in(professor: Professor, subject: str) -> bool:
    return any(course.split()[0] == subject for course in professor["courses"])


def reviews_their_courses(profile: dict[str, Any], professor: Professor) -> bool:
    """True when a profile has a review for a course number this professor teaches."""
    return bool(reviewed_numbers(profile) & taught_numbers(professor))


def newest_title(semesters: dict[str, list[Section]]) -> str:
    """The course's name in the newest semester it was taught. Courses get renamed: CS 2713 was
    "Computer Programming II" back when its sections were CS 1714. The semesters have to be in
    order already, oldest first."""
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

    def __init__(self, splits: Splits | None = None, catalog: Collected | None = None):
        self.splits = splits or {}
        self.codes = CourseCodes(catalog or {})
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
            for each in [name, *SAME_PROFESSOR.get(display, [])]:
                self.names.setdefault(match_key(each), []).append(display)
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

        codes = self.codes.current(course)
        teaches_course = [
            match
            for match in matches
            if any(code in self.professors[match]["courses"] for code in codes)
        ]
        teaches_subject = [
            match
            for match in matches
            if any(
                teaches_in(self.professors[match], code.split()[0]) for code in codes
            )
        ]
        return (teaches_course or teaches_subject or matches)[0]

    def add_section(self, professor: str, key: SectionKey, title: str) -> Section:
        """The section with this key. It's made, under this professor, if no source had it yet."""
        if key not in self.sections:
            section: Section = {
                "section": key.section,
                "title": title,  # Topics courses (like ARC 3433) have a different one per section.
                "syllabusCode": None,
                "grades": None,
                "instructorEvaluation": None,
                "courseEvaluation": None,
            }
            current_codes = self.codes.current(key.course)
            if current_codes != [key.course]:
                section["oldCode"] = key.course
            courses = self.professors[professor]["courses"]
            # A course that became two gets this same section in both, not a copy. So the scores and
            # syllabus added to it later show up in both.
            for code in current_codes:
                semesters = courses.setdefault(code, {"semesters": {}})["semesters"]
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
                    # Every row is the same instructor, so the first professor found is kept.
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

    def unsettled_codes(self) -> list[str]:
        """A line for each course code that still has to go in old_codes.py."""
        titles: dict[str, Counter[str]] = defaultdict(Counter)
        for key, section in self.sections.items():
            titles[key.course][section["title"]] += 1

        lines = []
        for code in sorted(titles):
            could_be = self.codes.could_be(code, set(titles[code]))
            if could_be:
                usual_title = titles[code].most_common(1)[0][0]
                courses = " or ".join(
                    f"{new} {self.codes.titles[new]}" for new in could_be
                )
                lines.append(
                    f"{code} {usual_title} ({titles[code].total()} sections): {courses}?"
                )
        return lines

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


def section_title(title: str, catalog_title: str) -> str:
    """The catalog's title, when a section's title is a short form of it: "Sustainable Land Use Mgmt".
    Any other title stays, because it can be the topic of a topics course."""
    cut_off = len(title.strip()) in (CUT_OFF_AT - 1, CUT_OFF_AT)
    if words(title) == words(catalog_title) or abbreviates(
        title, catalog_title, cut_off
    ):
        return catalog_title
    return title


def with_catalog_titles(
    professors: dict[str, dict[str, Any]], courses: dict[str, CatalogCourse]
) -> tuple[dict[str, dict[str, Any]], int]:
    """The professors with no courseName on their courses, and the catalog's titles on their
    sections. Also returns how many section titles changed."""
    output = {}
    changed = 0
    for name, professor in professors.items():
        new_courses = {}
        for code, course in professor["courses"].items():
            semesters = {}
            for term, sections in course["semesters"].items():
                semesters[term] = []
                for section in sections:
                    title = section_title(section["title"], courses[code]["title"])
                    changed += title != section["title"]
                    # A copy, because professors.json has the same section.
                    semesters[term].append({**section, "title": title})
            new_courses[code] = {"semesters": semesters}
        output[name] = {**professor, "courses": new_courses}
    return output, changed


def catalog_places(catalog: Collected) -> dict[str, Home]:
    """Every college and department in the catalog, by its plain_name."""
    places: dict[str, Home] = {}
    for college_name, college in catalog.items():
        places[plain_name(college_name)] = {"college": college_name, "department": None}
        for department in college["departments"]:
            places[plain_name(department)] = {
                "college": college_name,
                "department": department,
            }
    return places


def homes_named(name: str, places: dict[str, Home]) -> list[Home]:
    """What the catalog has for a source's name. Empty when it has nothing."""
    name = CATALOG_NAMES.get(name, name)
    # The directory lists two departments as one: "Bicultural-Bilingual Studies/Race, Ethnicity,
    # Gender and Sexuality Studies".
    names = [name] if plain_name(name) in places else name.split("/")
    return [places[plain_name(each)] for each in names if plain_name(each) in places]


def professor_home(
    directory: list[Home], faculty: list[Home], graded: list[Home]
) -> Home | None:
    """The department and college a professor is in now, from what each source says.

    The directory is the most current, then the faculty pages, then the grades. The first one
    with a department wins. When it has two, it's the one the grades say too.
    """
    sources = [directory, faculty, graded]
    for homes in sources:
        in_department = [home for home in homes if home["department"]]
        if in_department:
            return next(
                (home for home in in_department if home in graded), in_department[0]
            )
    # No department anywhere, so the college is all there is: "Honors College".
    return next((home for homes in sources for home in homes), None)


def professor_titles(directory: list[str], faculty: list[str]) -> list[str]:
    """A professor's titles, their rank first: ["Professor", "Department Chair"].

    They're the directory's. The faculty page's is used when the directory has no rank for them.
    """
    titles = directory
    if not any(RANK.search(title) for title in directory):
        # "Professor and Dean" already says "Dean".
        others = [
            title for title in directory if not any(title in each for each in faculty)
        ]
        titles = faculty + others
    # match only finds a rank at the start of a title.
    return sorted(dict.fromkeys(titles), key=lambda title: not RANK.match(title))


def with_homes_and_titles(
    professors: dict[str, dict[str, Any]], matches: Matches, places: dict[str, Home]
) -> tuple[dict[str, dict[str, Any]], list[str]]:
    """The professors with their college, department and titles, and the names of departments
    that departments.py has to settle."""
    output = {}
    unknown: set[str] = set()

    def homes(names: list[str]) -> list[Home]:
        for name in names:
            if name not in NOT_IN_CATALOG and not homes_named(name, places):
                unknown.add(name)
        return [home for name in names for home in homes_named(name, places)]

    for name, professor in professors.items():
        directory = matches.directory.get(name, [])
        faculty = matches.faculty.get(name, [])
        home = professor_home(
            homes(
                [
                    place
                    for each in directory
                    for place in each.departments + each.colleges
                ]
            ),
            homes([place for each in faculty for place in each.departments]),
            homes([professor["department"]] if professor["department"] else []),
        )
        output[name] = {
            "college": home["college"] if home else None,
            "department": home["department"] if home else None,
            "titles": professor_titles(
                [title for each in directory for title in each.titles],
                [title for each in faculty for title in each.titles],
            ),
            "courses": professor["courses"],
            "rmp": professor["rmp"],
        }
    return output, sorted(unknown)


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
    print(f"{len(unknown)} department names to settle in pipeline/combine/departments.py")
    for name in unknown:
        print(f"  {name}")


def combine_data() -> None:
    start = time.perf_counter()

    grades = load_collected("grade_distribution_data.json")
    bluebook = load_collected("bluebook_data.json")
    syllabi = load_collected("simple_syllabus_data.json")
    catalog = load_collected("catalog_data.json")
    splits = load_splits()

    combiner = Combiner(splits, catalog)
    combiner.add_grades(grades)
    combiner.add_bluebook(bluebook)
    combiner.add_syllabi(syllabi, terms_with_grades(grades))
    combiner.add_rmp(load_collected("rmp_data.json"))
    titles_changed = combiner.use_full_titles()
    professors = combiner.sorted_output()
    colleges = get_colleges(catalog)
    courses = get_courses(catalog, combiner.codes, get_moved_codes(combiner))

    with open(PROFESSORS_FILE, "w", encoding="utf-8") as file:
        json.dump(professors, file, separators=(",", ":"), ensure_ascii=False)

    kept, removed = unlisted_courses(professors, courses)
    all_courses = courses | kept
    listed = without_courses(professors, removed)
    check_courses_listed(listed, all_courses)
    listed, catalog_titles = with_catalog_titles(listed, all_courses)

    syllabus_emails = (
        read_json(SYLLABUS_EMAILS_FILE) if SYLLABUS_EMAILS_FILE.exists() else {}
    )
    matcher = Matcher(listed, combiner.names, all_courses, syllabus_emails)
    matches = matcher.match(
        directory_people(load_collected("directory_data.json")), faculty_people(catalog)
    )
    # Only the college, department and titles come from the matches. Emails stay out of the file.
    listed, unknown = with_homes_and_titles(listed, matches, catalog_places(catalog))
    combined = {"colleges": colleges, "courses": all_courses, "professors": listed}
    with open(COMBINED_FILE, "w", encoding="utf-8") as file:
        json.dump(combined, file, separators=(",", ":"), ensure_ascii=False)
    same_names = write_report(REPORT_FILE, grades, bluebook, syllabi, splits)

    print_summary(professors, combiner, titles_changed, same_names)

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
        f"not in the catalog: {len(kept)} courses kept, {len(removed)} removed | "
        f"{len(professors) - len(listed)} professors removed"
    )
    with_old_titles = sum(bool(course["formerTitles"]) for course in courses.values())
    print(
        f"catalog titles: {catalog_titles} sections | with old titles: {with_old_titles} courses"
    )

    with open(TO_READ_FILE, "w", encoding="utf-8") as file:
        json.dump(matches.to_read, file)
    unsure = write_unsure_report(UNSURE_FILE, matches.unsure, matcher)
    print_matches(matches, unsure)
    print_homes(listed, unknown)
    print(f"Took {time.perf_counter() - start:.1f}s")


if __name__ == "__main__":
    combine_data()
