"""What the data looks like: the fields a section, a course and a professor have.

Nothing here does any work. The other files import these, so they all agree on the names.
"""

from typing import Any, NamedTuple, NotRequired, TypedDict

# What one collector saved. The grade and Bluebook files are keyed by professor name;
# Simple Syllabus and Rate My Professors by their own ids, with the name inside.
Collected = dict[str, Any]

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
