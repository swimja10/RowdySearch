"""Picks the full version of a course's title.

UTSA's grade spreadsheets and Bluebook cut titles off at 30 characters and abbreviate them, so the
same course shows up as "Quantitative Analysis for Acc" in one place and "Quantitative Analysis for
Accountants" on Simple Syllabus. When one title a course has had is a short form of another, the
longer one is used for both.

Only titles of the same course are ever compared, so "Calculus I" can't be taken for a short form
of some other course's "Calculus II".
"""

import re
from collections import Counter
from typing import Any

from combine.schemas import CatalogCourse

# Titles are cut off here in the grade spreadsheets and on Bluebook. A trailing space is trimmed,
# so a cut-off title is 29 or 30 characters long.
CUT_OFF_AT = 30

# Words a short title may leave out: "Design Analysis of Algorithms" for "Design and Analysis of Algorithms".
LITTLE_WORDS = {"a", "an", "and", "at", "for", "in", "of", "on", "the", "to", "with"}
# Words that are never short for a longer one: "Bass" isn't "Bassoon".
WHOLE_WORDS = {"bass"}
ROMAN_NUMERALS = ["i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "ix", "x"]

# How many sections had a title, by source: "grades", "bluebook", and "syllabus".
TitleSources = Counter[str]


def words(title: str) -> list[str]:
    """A title's words, in lowercase, with "&" as "and" and roman numerals as numbers."""
    found = re.findall(r"[a-z0-9]+", title.lower().replace("&", " and "))
    return [
        str(ROMAN_NUMERALS.index(word) + 1) if word in ROMAN_NUMERALS else word
        for word in found
    ]


def stands_for(short: str, long: str) -> bool:
    """True when one word is a short form of another: its start ("Intro" for "Introduction"), or
    its first letter and some of the rest in order ("Mgmt" for "Management")."""
    if short == long:
        return True
    # A number is never short for another one ("1" isn't "12"), and neither is a single letter.
    if short.isdigit() or long.isdigit() or len(short) < 2:
        return False
    if short in WHOLE_WORDS:
        return False
    if long.startswith(short):
        return True
    # `in` uses up `letters` as it looks, so each letter has to come after the one before it.
    letters = iter(long)
    return (
        len(short) >= 3
        and short[0] == long[0]
        and all(letter in letters for letter in short)
    )


def place_of(
    word: str, long: list[str], start: int, may_stop_partway: bool
) -> int | None:
    """Where in `long`, from `start` on, `word` stands for a word. Only little words may be
    passed over on the way there. None when it stands for nothing. With `may_stop_partway`,
    a word's cut-off start counts too, even a single letter."""
    for place in range(start, len(long)):
        candidate = long[place]
        if stands_for(word, candidate) or (
            may_stop_partway and candidate.startswith(word)
        ):
            return place
        if candidate not in LITTLE_WORDS:
            return None
    return None


def abbreviates(short_title: str, long_title: str, cut_off: bool = False) -> bool:
    """True when `short_title` is a short form of `long_title`: each of its words stands for a word
    of the long one, in order, and the long one only adds little words. A title that was cut off
    (`cut_off`) may also stop partway through the long one, even in the middle of a word.
    """
    short, long = words(short_title), words(long_title)
    if len(" ".join(long)) <= len(" ".join(short)):
        return False

    place = 0
    for number, word in enumerate(short):
        # A little word the long title doesn't have at this spot is skipped.
        if word in LITTLE_WORDS and (place == len(long) or long[place] != word):
            continue
        is_last = number == len(short) - 1
        found = place_of(word, long, place, may_stop_partway=cut_off and is_last)
        if found is None:
            return False
        place = found + 1

    return cut_off or all(word in LITTLE_WORDS for word in long[place:])


def may_be_cut_off(title: str, sources: TitleSources) -> bool:
    """True when a title is the length a cut-off one would be, and came from a source that cuts them."""
    is_cut_off_length = len(title.strip()) in (CUT_OFF_AT - 1, CUT_OFF_AT)
    return is_cut_off_length and (sources["grades"] > 0 or sources["bluebook"] > 0)


def full_titles(titles: dict[str, TitleSources]) -> dict[str, str]:
    """For every title one course has had, the title to show instead (often the same one).

    `titles` is {title: how many sections had it, by source}. Simple Syllabus has the full titles,
    so its spelling wins when two titles have the same words.
    """

    def uses(title: str) -> int:
        return sum(titles[title].values())

    def rank(title: str) -> tuple[bool, int, int, str]:
        return (
            titles[title]["syllabus"] > 0,
            len(" ".join(words(title))),
            uses(title),
            title,
        )

    def is_better(current: str, other: str) -> bool:
        # A list of a cross-listed class's titles ("Title A ; Title B") isn't a title to switch to.
        if ";" in other:
            return False
        if abbreviates(current, other, may_be_cut_off(current, titles[current])):
            return True
        # The same words written another way ("Foundations Of Accounting"): the better-ranked spelling.
        return words(current) == words(other) and rank(other) > rank(current)

    def fullest(title: str) -> str:
        """Follows a title to a better one, and that one to a better one, until there is none."""
        current, seen = title, {title}
        while True:
            better = [
                other
                for other in titles
                if other not in seen and is_better(current, other)
            ]
            if not better:
                return current
            current = max(better, key=rank)
            seen.add(current)

    return {title: fullest(title) for title in titles}


def section_title(title: str, catalog_title: str) -> str:
    """The catalog's title, when a section's title is a short form of it ("Sustainable Land Use Mgmt")
    or only has its spaces in other places ("BusinessAnalytics Applications").
    Any other title stays, because it can be the topic of a topics course."""
    cut_off = len(title.strip()) in (CUT_OFF_AT - 1, CUT_OFF_AT)
    same_without_spaces = "".join(words(title)) == "".join(words(catalog_title))
    if same_without_spaces or abbreviates(title, catalog_title, cut_off):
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
