"""How a professor's name is read, written, and matched between the six sources.

The grade spreadsheets write "Vaello, Linda", Bluebook "Vaello, Linda R", and Rate My Professors
and Simple Syllabus "Linda Vaello". They're matched on the first word of the first name and the
last word of the surname.

The college directories write "Ram Krishnan, PhD", and the catalog's faculty pages
"Allo, Jr., August J.". Those two have functions of their own, at the end.
"""

import re
import unicodedata

TITLES = {"dr", "phd", "edd"}
# Left out when matching, kept when the name is shown.
NAME_SUFFIXES = {"jr", "sr", "ii", "iii", "iv"}

# What every spelling of one name shares: (first word of the first name, last word of the surname).
MatchKey = tuple[str, str]


def split_name(name: str) -> tuple[str, str]:
    """A name's (first, last) without titles: "Dr. Vaello, Linda R" -> ("Linda R", "Vaello")."""
    words = [
        word for word in name.split() if word.replace(".", "").lower() not in TITLES
    ]
    untitled = " ".join(words)
    if "," in untitled:
        last, first = untitled.split(",", 1)
    else:
        first, _, last = untitled.partition(" ")
    return first.strip(), last.strip()


def display_name(name: str) -> str:
    """The name as RowdySearch shows it: "Vaello, Linda" -> "Linda Vaello"."""
    first, last = split_name(name)
    return f"{first} {last}"


def match_key(name: str) -> MatchKey | None:
    """What a name is matched on, or None when it has no first or last part.

    "Vaello, Linda R" and "Linda Vaello Jr." both give ("linda", "vaello").
    """
    # Rate My Professors and the faculty pages can have a curly apostrophe: "Adam O’Riordan".
    straight = name.replace("’", "'")
    # Takes the accents off. NFKD turns "é" into "e" and a separate accent, and ASCII drops the accent.
    plain = (
        unicodedata.normalize("NFKD", straight)
        .encode("ascii", "ignore")
        .decode()
        .lower()
    )
    first, last = split_name(plain)
    surname = [
        word for word in last.split() if word.replace(".", "") not in NAME_SUFFIXES
    ]
    if not first or not surname:
        return None
    # The grades write an initial without its period: "Cassill, J".
    return first.split()[0].rstrip("."), surname[-1]


def middle_names(name: str) -> list[str]:
    """The words of a first name after the first: "Smith, Jennifer Alison" -> ["Alison"]."""
    first, _ = split_name(name)
    return first.split()[1:]


def directory_key(name: str) -> MatchKey | None:
    """match_key for a name in the directory, where a comma starts the degrees:
    "Ram Krishnan, PhD" -> ("ram", "krishnan")."""
    without_degrees = name.split(",")[0]
    # A few names have a footnote's * or a nickname in quotes.
    return match_key(re.sub(r'[*"]', "", without_degrees))


def faculty_key(name: str) -> MatchKey | None:
    """match_key for a name on the faculty pages, where "Jr." can have a comma of its own:
    "Allo, Jr., August J." -> ("august", "allo")."""
    parts = [
        part
        for part in name.split(",")
        if part.strip(" .").lower() not in NAME_SUFFIXES
    ]
    return match_key(",".join(parts))


def email_key(email: str) -> MatchKey | None:
    """match_key for the name in an email: "robert.tillyer@utsa.edu" -> ("robert", "tillyer").
    A number at the end is left out: "carlos.rodriguez3" is Carlos Rodriguez."""
    before_at = email.split("@")[0]
    return match_key(before_at.rstrip("0123456789").replace(".", " "))
