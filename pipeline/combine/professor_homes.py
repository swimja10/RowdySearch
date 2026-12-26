"""Gives each professor their college, department and titles.

They come from the directory, the faculty pages and the grades. match_people.py finds which
entries in the directory and on the faculty pages are theirs.
"""

import re
from typing import Any

from combine.departments import CATALOG_NAMES, NOT_IN_CATALOG, plain_name
from combine.match_people import Matches
from combine.schemas import Collected, Home

# A rank at the start of a title or after a comma or "and": "Associate Professor of Practice" or
# "Program Director, Associate Professor of Instruction", and not "Graham Weston Endowed Professor".
RANK = re.compile(
    r"(^|, | and )((Adjoint|Adjunct|Assistant|Associate|Asst|Clinical|Distinguished|Emeritus"
    r"|Research|Senior|Visiting) )*(Professor|Lecturer|Instructor)\b"
)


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
        directory_places = [
            place for each in directory for place in each.departments + each.colleges
        ]
        faculty_places = [place for each in faculty for place in each.departments]
        graded_places = [professor["department"]] if professor["department"] else []
        home = professor_home(
            homes(directory_places), homes(faculty_places), homes(graded_places)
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
