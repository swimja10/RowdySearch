"""How a professor's name is read, written, and matched between the four sources.

The grade spreadsheets write "Vaello, Linda", Bluebook "Vaello, Linda R", and Rate My Professors
and Simple Syllabus "Linda Vaello". They're matched on the first word of the first name and the
last word of the surname.
"""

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
    plain = (
        unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode().lower()
    )
    first, last = split_name(plain)
    surname = [
        word for word in last.split() if word.replace(".", "") not in NAME_SUFFIXES
    ]
    if not first or not surname:
        return None
    return first.split()[0], surname[-1]


def middle_names(name: str) -> list[str]:
    """The words of a first name after the first: "Smith, Jennifer Alison" -> ["Alison"]."""
    first, _ = split_name(name)
    return first.split()[1:]
