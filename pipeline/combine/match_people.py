"""Finds each professor's entry in the college directories and on the catalog's faculty pages.

combine_data.py uses this. A person is matched to a professor by the first of these that works:
  1. matched_names.py, where a person settled it by hand.
  2. Their name.
  3. The name in their directory email: "Rob Tillyer" has robert.tillyer@utsa.edu.
  4. The email on the professor's syllabus, saved by collectors/syllabus_emails.py. Only the
     syllabi of professors the first three can't settle are read.

A person who matches nobody is left out: with no sections, there's nothing to show for them.
"""

import re
import unicodedata
from collections import defaultdict
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

from collectors.common_format import term_key
from combine.matched_names import (
    ONE_PERSON,
    OTHER_NAMES,
    SOMEBODY_ELSE,
    TWO_PEOPLE,
)
from combine.professor_names import (
    MatchKey,
    directory_key,
    email_key,
    faculty_key,
    match_key,
)

SYLLABUS_LINK = "https://utsa.simplesyllabus.com/en-US/doc/"

# Words that are in too many departments' names to say which one it is.
COMMON_WORDS = {
    "and",
    "college",
    "department",
    "for",
    "of",
    "school",
    "science",
    "sciences",
    "studies",
    "the",
}

# Syllabus code -> the emails on that syllabus. Empty when it has none.
SyllabusEmails = dict[str, list[str]]


@dataclass
class Person:
    """Somebody in the directory or on the faculty pages, with every department that lists them."""

    name: str  # "Ram Krishnan, PhD" or "Agrawal, Sharad C."
    key: MatchKey | None
    email: str | None = None
    departments: list[str] = field(default_factory=list)
    colleges: list[str] = field(
        default_factory=list
    )  # the directory's, one for each department
    titles: list[str] = field(default_factory=list)  # "Professor", "Department Chair"


def directory_people(directory: dict[str, Any]) -> list[Person]:
    """Everyone in the directory. Somebody in two departments is one person, by their email."""
    people: dict[str, Person] = {}
    for college, departments in directory.items():
        for department, listed in departments.items():
            for email_or_name, entry in listed.items():
                if email_or_name not in people:
                    email = email_or_name if "@" in email_or_name else None
                    name = entry["name"]
                    people[email_or_name] = Person(name, directory_key(name), email)
                people[email_or_name].departments.append(department)
                people[email_or_name].colleges.append(college)
                people[email_or_name].titles += entry["titles"]
    return list(people.values())


def faculty_people(catalog: dict[str, Any]) -> list[Person]:
    """Everyone on the catalog's faculty pages, once for each page that lists them. They aren't
    joined by name, because two people can share one: "Smith, Jennifer" is on two pages."""
    people: list[Person] = []
    for college_name, college in catalog.items():
        places = [(college_name, college["faculty"])]
        for department_name, department in college["departments"].items():
            places.append((department_name, department["faculty"]))
        for place, faculty in places:
            for name, entry in faculty.items():
                key = faculty_key(name)
                people.append(
                    Person(name, key, departments=[place], titles=[entry["title"]])
                )
    return people


def department_words(name: str) -> set[str]:
    """The words that say which department it is, cut to five letters so "Accounting" and
    "Account" are the same: "Department of Political Science" -> {"polit"}."""
    return {
        word[:5]
        for word in re.findall(r"[a-z]+", name.lower())
        if word not in COMMON_WORDS
    }


def name_words(name: str) -> set[str]:
    """The words of a name without its degrees and initials: "Kumar Thummapudi, Ph.D." ->
    {"kumar", "thummapudi"}."""
    # Takes the accents off, like match_key.
    plain = unicodedata.normalize("NFKD", name.split(",")[0]).encode("ascii", "ignore")
    return set(re.findall(r"[a-z]{3,}", plain.decode().lower()))


def share_a_surname(first: str, second: str) -> bool:
    """True when two names share a word after their first one: "Felicia Castro" and "Felicia
    Castro-Villarreal, Ph.D."."""
    surnames = [name_words(name.partition(" ")[2]) for name in (first, second)]
    return bool(surnames[0] & surnames[1])


def syllabi(professor: dict[str, Any]) -> list[tuple[str, str, str]]:
    """A professor's syllabi as (term, course, syllabus code), newest first."""
    found = [
        (term, course, section["syllabusCode"])
        for course, info in professor["courses"].items()
        for term, sections in info["semesters"].items()
        for section in sections
        if section["syllabusCode"]
    ]
    return sorted(found, key=lambda each: term_key(each[0]), reverse=True)


def syllabi_by_subject(professor: dict[str, Any]) -> dict[str, list[str]]:
    """The codes of a professor's syllabi in each subject, newest first. Two people with one
    name usually teach different subjects."""
    by_subject: dict[str, list[str]] = defaultdict(list)
    for _, course, code in syllabi(professor):
        by_subject[course.split()[0]].append(code)
    return by_subject


@dataclass
class Unsure:
    """A professor whose directory entry a person has to settle."""

    professor: str
    people: list[Person]  # who in the directory it could be
    syllabi: list[str]  # the codes of the syllabi that can settle it


@dataclass
class Matches:
    directory: dict[
        str, list[Person]
    ]  # professor -> their entry, or two for one person
    faculty: dict[str, list[Person]]  # professor -> their faculty page listings
    unsure: list[Unsure]
    to_read: list[str]  # the codes of the syllabi whose emails aren't saved yet
    # "directory" -> {"matched": 1270, "unsure": 9, "nobody": 315}, and "faculty pages" too
    counts: dict[str, dict[str, int]]


class Matcher:
    def __init__(
        self,
        professors: dict[str, dict[str, Any]],
        names: dict[MatchKey | None, list[str]],
        courses: dict[str, Any],
        syllabus_emails: SyllabusEmails,
    ):
        """`names` is the Combiner's: match key -> the professors with that name."""
        self.professors = professors
        self.names = names
        self.syllabus_emails = syllabus_emails
        self.other_names = {
            match_key(other_name): professor
            for professor, other_names in OTHER_NAMES.items()
            for other_name in other_names
        }
        settled = set(OTHER_NAMES) | SOMEBODY_ELSE | ONE_PERSON | TWO_PEOPLE
        if settled - set(professors):
            raise ValueError(
                f"matched_names.py: no professor named {sorted(settled - set(professors))}."
            )

        # professor -> the words of their department, and of the ones their courses are in
        self.department_words: dict[str, set[str]] = {}
        for name, professor in professors.items():
            departments = {professor["department"] or ""}
            for code in professor["courses"]:
                for home in courses[code]["homes"]:
                    departments.add(home["department"] or home["college"])
            self.department_words[name] = set().union(
                *map(department_words, departments)
            )

        # What match() has found so far.
        self.matched: dict[str, list[Person]] = defaultdict(list)  # from the directory
        self.nobody: list[
            Person
        ] = []  # in the directory, and no professor has their name
        # How many people in the directory have a name that could be several people's
        self.undecided = 0
        self.unsure: list[Unsure] = []
        self.to_read: list[str] = []
        self.pages: dict[str, list[Person]] = defaultdict(
            list
        )  # from the faculty pages

    def fits(self, professor: str, person: Person) -> bool:
        """True when a person's department is one the professor teaches in."""
        words = set().union(*map(department_words, person.departments))
        return bool(words & self.department_words[professor])

    def named(self, key: MatchKey | None, person: Person) -> list[str]:
        """The professors with this name. When two share it, only the one whose department fits."""
        found = [name for name in self.names.get(key, []) if name in self.professors]
        fitting = [name for name in found if self.fits(name, person)]
        return fitting if len(found) > 1 and len(fitting) == 1 else found

    def find(self, person: Person) -> list[str]:
        """The professors a person could be, from their name or the name in their email."""
        if person.key in self.other_names:
            return [self.other_names[person.key]]
        found = self.named(person.key, person)
        if not found and person.email:
            found = self.named(email_key(person.email), person)
        return found

    def saved_emails(self, professor: str) -> set[str]:
        codes = [code for _, _, code in syllabi(self.professors[professor])]
        return {email for code in codes for email in self.syllabus_emails.get(code, [])}

    def by_syllabus(self, professor: str, similar: list[Person]) -> Person | None:
        """The one similar person whose email is on this professor's syllabus. A different email
        proves nothing: Jeffery Boone's syllabus has jeffery.boone, and the directory jeff.boone."""
        emails = self.saved_emails(professor)
        same = [person for person in similar if person.email in emails]
        return same[0] if len(same) == 1 else None

    def unread(self, codes: list[str]) -> list[str]:
        """The newest of these syllabi, unless one of them was read already."""
        return [] if any(code in self.syllabus_emails for code in codes) else codes[:1]

    def match_directory(self, directory: list[Person]) -> None:
        """Matches the people whose name, or the name in their email, is one professor's."""
        for person in directory:
            found = self.find(person)
            if len(found) == 1:
                self.matched[found[0]].append(person)
            elif found:
                self.undecided += 1
            else:
                self.nobody.append(person)

    def set_aside_shared(self) -> None:
        """Takes back the professors that two people matched. The directory has somebody twice, or
        it's a name two people share."""
        # A name in TWO_PEOPLE is always taken back, even if only one person matched it. A person
        # already settled it, so it isn't added to `unsure`.
        for name in sorted(set(self.matched) | TWO_PEOPLE):
            if name not in TWO_PEOPLE and (
                len(self.matched[name]) == 1 or name in ONE_PERSON
            ):
                continue
            people = self.matched.pop(name, [])
            self.undecided += len(people)
            newest = []
            for codes in syllabi_by_subject(self.professors[name]).values():
                self.to_read += self.unread(codes)
                newest.append(codes[0])
            if name not in TWO_PEOPLE:
                self.unsure.append(Unsure(name, people, newest))

    def match_by_syllabus(self) -> None:
        """Matches the professors who are left to somebody with a similar name, when that person's
        email is on their syllabus."""
        left = set(self.professors) - set(self.matched) - TWO_PEOPLE - SOMEBODY_ELSE
        for name in sorted(left):
            similar = [
                person
                for person in self.nobody
                if name_words(name) & name_words(person.name)
                and self.fits(name, person)
            ]
            person = self.by_syllabus(name, similar)
            if person:
                self.matched[name].append(person)
            elif similar:
                codes = [code for _, _, code in syllabi(self.professors[name])]
                self.to_read += self.unread(codes)
                # When only the first name is the same, it's most likely somebody else, so a person
                # isn't asked.
                relatives = [
                    each for each in similar if share_a_surname(name, each.name)
                ]
                if relatives:
                    self.unsure.append(Unsure(name, relatives, codes[:1]))

    def match_faculty_pages(self, faculty: list[Person]) -> dict[str, int]:
        """Matches the people on the faculty pages, and returns how many matched."""
        in_directory = {
            person.key: name
            for name, people in self.matched.items()
            for person in people
        }
        counts = {"matched": 0, "unsure": 0, "nobody": 0}
        for person in faculty:
            found = self.find(person)
            # The faculty page can have the same nickname as the directory.
            if not found and person.key in in_directory:
                found = [in_directory[person.key]]
            if len(found) == 1 and found[0] not in TWO_PEOPLE:
                self.pages[found[0]].append(person)
                counts["matched"] += 1
            else:
                counts["unsure" if found else "nobody"] += 1
        return counts

    def match(self, directory: list[Person], faculty: list[Person]) -> Matches:
        self.match_directory(directory)
        self.set_aside_shared()
        self.match_by_syllabus()
        page_counts = self.match_faculty_pages(faculty)

        # Somebody can be matched to two professors, and counts once.
        matched_ids = {id(person) for people in self.matched.values() for person in people}
        return Matches(
            directory=dict(self.matched),
            faculty=dict(self.pages),
            unsure=self.unsure,
            to_read=sorted(set(self.to_read)),
            counts={
                "directory": {
                    "matched": len(matched_ids),
                    "unsure": self.undecided,
                    "nobody": len(directory) - len(matched_ids) - self.undecided,
                },
                "faculty pages": page_counts,
            },
        )


REPORT_INTRODUCTION = """# Professors to match by hand

Made by `pipeline/combine_data.py`. Nobody here is matched to the directory yet.

Each professor below has a similar name in the directory, in a department they teach in. Open the
syllabus to see who they are, add them to a list in `pipeline/combine/matched_names.py`, and run
`pipeline/combine_data.py` again:

- The same person: `OTHER_NAMES`
- Somebody else: `SOMEBODY_ELSE`
- One person the directory lists twice: `ONE_PERSON`
- Two people with one name: `TWO_PEOPLE`
"""


def write_unsure_report(path: Path, unsure: list[Unsure], matcher: Matcher) -> int:
    """Writes the professors a person has to settle, and returns how many there are."""
    lines = [REPORT_INTRODUCTION]
    for each in unsure:
        department = matcher.professors[each.professor]["department"]
        lines.append(f"## {each.professor}\n")
        lines.append(f"- Teaches in: {department or 'no department'}")
        for person in each.people:
            departments = ", ".join(person.departments)
            lines.append(
                f"- Directory: {person.name}, {departments} ({person.email or 'no email'})"
            )
        emails = ", ".join(sorted(matcher.saved_emails(each.professor)))
        for code in each.syllabi:
            lines.append(f"- Syllabus: {SYLLABUS_LINK}{code} ({emails or 'no email'})")
        lines.append("")
    path.write_text("\n".join(lines), encoding="utf-8")
    return len(unsure)
