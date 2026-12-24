import time
from pathlib import Path
from typing import TypedDict
import pandas as pd
from collectors.common_format import save, term_key
import warnings

GRADE_DIR = Path(__file__).resolve().parents[2] / "data" / "grade_spreadsheets"

GRADES = {
    "A+",
    "A",
    "A-",
    "B+",
    "B",
    "B-",
    "C+",
    "C",
    "C-",
    "D+",
    "D",
    "D-",
    "F",
    "W",
    "IN",
    "IW",
    "IF",
}

warnings.filterwarnings(
    "ignore",
    message="Workbook contains no default style",
    category=UserWarning,
    module="openpyxl",
)


# What one spreadsheet cell holds. A blank cell is not text: pandas reads it as a float.
Cell = str | int | float


class Section(TypedDict):
    """One section as the spreadsheet lists it."""

    term: str  # "Fall 2022"
    section: str  # "001"
    college: str | None  # "Business"
    department: str | None  # "Accounting"
    totalStudents: int
    grades: dict[str, int]  # "A-" -> how many students got it


class Course(TypedDict):
    title: str  # "Foundations Of Accounting"
    sections: list[Section]


class Professor(TypedDict):
    courses: dict[str, Course]  # "ACC 2003" -> the course


Professors = dict[str, Professor]  # "Last, First" -> the professor


def term_from_path(file_path: Path) -> str:
    return " ".join(file_path.stem.split("_")[-2:])


def add_section(
    professors: Professors,
    professor_name: str,
    course_id: str,
    title: str,
    section_info: Section,
) -> None:
    courses: dict[str, Course] = professors.setdefault(professor_name, {"courses": {}})[
        "courses"
    ]
    course: Course = courses.setdefault(course_id, {"title": title, "sections": []})
    # the files are read oldest first, so the newest term's title is the one kept
    course["title"] = title
    course["sections"].append(section_info)


def tidy(value: Cell) -> str | None:
    # "Management Science  & Statisti" has two spaces in the spreadsheet. Blank cells aren't text.
    return " ".join(value.split()) if isinstance(value, str) else None


def read_spreadsheet(df: pd.DataFrame, term: str, professors: Professors) -> None:
    course_id: str | None = None
    section: str | None = None
    title: str | None = None
    professor_name: Cell | None = None  # a float when the cell is blank
    college: str | None = None
    department: str | None = None
    grades: dict[str, int] = {}

    # Each row starts with a label that says what the row is.
    # One section reads, top to bottom:
    #   SEC                  the section number
    #   CRN                  its title and its professor
    #   A, B+, ...           one row per grade, with how many students got it
    #   TOTALS by Subj/Crse  the section's total, despite the name. It ends the section.
    # SUB/CRS, the course code, comes once, above all of that course's sections.
    for label, value, name, professor in df.itertuples(index=False, name=None):
        # The spreadsheet names a college and a department once, above all of their sections.
        if label == "COLL":
            college = tidy(value)
        elif label == "DEPT":
            department = tidy(value)
        elif label == "SUB/CRS":
            course_id = value
        elif label == "SEC":
            section = value
        elif label == "CRN":
            title = tidy(name)
            professor_name = professor
            grades = {}
        elif label == "TOTALS by Subj/Crse":
            # a section with no professor has nobody to file it under, so it is left out
            if not isinstance(professor_name, str):
                continue
            if course_id is None or section is None or title is None:
                raise ValueError(f"{term}: a section has no course code, number or title")
            section_info: Section = {
                "term": term,
                "section": section,
                "college": college,
                "department": department,
                "totalStudents": int(value),
                "grades": grades,
            }
            add_section(professors, professor_name, course_id, title, section_info)
        elif label in GRADES:
            grades[label] = int(value)


def collect_grades() -> None:
    start: float = time.perf_counter()
    professors: Professors = {}

    files: list[Path] = sorted(
        GRADE_DIR.glob("Grade_Distribution_*.csv"),
        key=lambda path: term_key(term_from_path(path)),
    )
    if not files:
        raise FileNotFoundError(f"No grade files found in {GRADE_DIR}")

    for file_path in files:
        # the files are Excel workbooks with a .csv name, so read_csv cannot open them
        df: pd.DataFrame = pd.read_excel(
            file_path, header=None, engine="openpyxl", usecols=[0, 1, 2, 3]
        )
        term: str = term_from_path(file_path)
        read_spreadsheet(df, term, professors)
        print(f"Term: {term} is completed!")

    save(professors, "grade_distribution_data.json")

    print("Grade distribution is done!")
    print(f"Took {time.perf_counter() - start:.1f}s\n")


if __name__ == "__main__":
    start = time.perf_counter()
    collect_grades()
    print(f"Took {time.perf_counter() - start:.1f}s")
