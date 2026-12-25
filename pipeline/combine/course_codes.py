"""Finds what a course's code is today: BIO 1033 is NDRB 1033 now.

The catalog's "Formerly" notes say which codes changed. old_codes.py has the ones the notes don't
settle, and CourseCodes uses both.
"""

import re
from collections import Counter, defaultdict
from collections.abc import Iterator
from typing import Any

from combine.course_titles import abbreviates, words
from combine.old_codes import KEPT, MOVED, RENAMED_SUBJECTS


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
