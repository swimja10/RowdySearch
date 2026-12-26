"""Builds every professor's courses and sections from the four sources.

Combiner takes them one at a time: the grades, Bluebook, Simple Syllabus, and Rate My Professors.
The functions above it each do one small part of that.
"""

import base64
import re
from collections import Counter, defaultdict
from collections.abc import Iterator
from typing import Any

from collectors.common_format import term_key
from combine.course_codes import CourseCodes
from combine.course_titles import TitleSources, full_titles
from combine.departments import SHARED_UNITS, is_department, written_out
from combine.files import SPLITS_FILE
from combine.match_people import name_words
from combine.matched_names import OTHER_NAMES
from combine.professor_names import MatchKey, display_name, match_key
from combine.schemas import Collected, Professor, Section, SectionKey, Splits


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


def people_listed(syllabi: Collected) -> dict[SectionKey, list[str]]:
    """Each section with the Simple Syllabus ids of everyone on its syllabus. That can be a
    coordinator or an assistant too, not only who teaches it."""
    people: dict[SectionKey, list[str]] = defaultdict(list)
    for person_id, instructor in syllabi.items():
        for key, _, _ in syllabus_rows(instructor):
            if person_id not in people[key]:
                people[key].append(person_id)
    return people


def is_on_page(name: str, emails: list[str]) -> bool:
    """True when one of a syllabus's emails is this person's. Part of the name is enough: Andleeb
    Irfan has andleeb.ara@utsa.edu."""
    return any(name_words(name) & name_words(email.split("@")[0]) for email in emails)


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
        # The codes of the syllabi that list several people, and whose emails aren't saved yet
        self.to_read: list[str] = []
        # course -> {title: how many sections had it, by source}, for choosing each title's full version
        self.titles: dict[str, dict[str, TitleSources]] = defaultdict(
            lambda: defaultdict(Counter)
        )

    def add_professor(self, name: str, display: str | None = None) -> str:
        display = display or display_name(name)
        if display not in self.professors:
            self.professors[display] = {"courses": {}, "rmp": []}
            for each in [name, *OTHER_NAMES.get(display, [])]:
                same_name = self.names.setdefault(match_key(each), [])
                # "M Guentzel" and "M. Neal Guentzel" have the same match key.
                if display not in same_name:
                    same_name.append(display)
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

    def known_professor(
        self, instructor: dict[str, Any], people: dict[SectionKey, list[str]]
    ) -> str | None:
        """The professor somebody on Simple Syllabus already is here, even by another name: "Dan
        Karam" is whoever has Dan Karam's sections, Daniel Karam. None when there are no such sections.

        A syllabus that lists several people doesn't count, or an assistant would be taken for
        the coordinator who is on all their syllabi."""
        known = Counter(
            self.owners[key]
            for key, _, _ in syllabus_rows(instructor)
            if key in self.owners and len(people[key]) == 1
        )
        return known.most_common(1)[0][0] if known else None

    def courses_taught(
        self,
        instructor: dict[str, Any],
        people: dict[SectionKey, list[str]],
        course: str,
    ) -> set[str]:
        """The courses somebody on Simple Syllabus has taught. Empty when nobody here has their name."""
        professor = self.known_professor(instructor, people)
        if professor is None:
            if match_key(instructor["name"]) not in self.names:
                return set()
            professor = self.find_professor(instructor["name"], course)
        return set(self.professors[professor]["courses"])

    def pick_teacher(
        self,
        key: SectionKey,
        syllabi: Collected,
        people: dict[SectionKey, list[str]],
        emails: list[str],
    ) -> str:
        """The id of the person who most likely teaches a section when Simple Syllabus lists
        several. `emails` are the ones on the syllabus's own page."""
        # Simple Syllabus also lists people who only edit the syllabus. The page leaves them out.
        on_page = [
            each for each in people[key] if is_on_page(syllabi[each]["name"], emails)
        ]
        candidates = on_page or people[key]

        # Somebody who taught this course before, or else anything before.
        taught = {
            each: self.courses_taught(syllabi[each], people, key.course)
            for each in candidates
        }
        this_course = set(self.codes.current(key.course))
        candidates = (
            [each for each in candidates if taught[each] & this_course]
            or [each for each in candidates if taught[each]]
            or candidates
        )

        # A coordinator is on many syllabi, so whoever is on the fewest that term.
        def sections_that_term(person_id: str) -> int:
            return sum(
                person_id in listed
                for section, listed in people.items()
                if section.term == key.term
            )

        return min(candidates, key=sections_that_term)

    def pick_teachers(
        self,
        syllabi: Collected,
        people: dict[SectionKey, list[str]],
        graded_terms: set[str],
        syllabus_emails: dict[str, list[str]],
    ) -> dict[SectionKey, str]:
        """Who teaches each new section whose syllabus lists several people, by their id."""
        teachers: dict[SectionKey, str] = {}
        for instructor in syllabi.values():
            for key, _, code in syllabus_rows(instructor):
                is_new = key not in self.sections and key.term not in graded_terms
                if not is_new or len(people[key]) == 1 or key in teachers:
                    continue
                if code not in syllabus_emails:
                    self.to_read.append(code)
                emails = syllabus_emails.get(code, [])
                teachers[key] = self.pick_teacher(key, syllabi, people, emails)
        return teachers

    def add_syllabi(
        self,
        syllabi: Collected,
        graded_terms: set[str],
        syllabus_emails: dict[str, list[str]],
    ) -> None:
        """`syllabus_emails` is what collectors/syllabus_emails.py saved: syllabus code -> emails."""
        people = people_listed(syllabi)
        # All picked before any section is added, so "taught before" is only what was taught before.
        teachers = self.pick_teachers(syllabi, people, graded_terms, syllabus_emails)

        for person_id, instructor in syllabi.items():
            rows = syllabus_rows(instructor)
            professor = self.known_professor(instructor, people)

            for key, title, syllabus_code in rows:
                self.count_title(key.course, title, "syllabus")
                if key not in self.sections:
                    # A syllabus only makes a new section in a term that has no grades yet.
                    if key.term in graded_terms:
                        continue
                    # Somebody else on this syllabus teaches it.
                    if key in teachers and teachers[key] != person_id:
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
