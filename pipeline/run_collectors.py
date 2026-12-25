"""Runs the whole pipeline: every collector, and then combine_data.py.

    python3 pipeline/run_collectors.py

The order matters in two places: professors adds to the file that catalog saves, and
Bluebook searches the professors found in the grade data.

Each collector saves what it finds in data/raw_data/. An error in one stops the run before
anything is combined. To combine what is already saved, run combine_data.py by itself.
"""

import json

from collectors.catalog import collect_catalog
from collectors.professors import collect_professors
from collectors.directory import collect_directory
from collectors.blue_book import collect_bluebook
from collectors.grade_distribution import collect_grades
from collectors.rmp import collect_rmp
from collectors.simple_syllabus import collect_syllabi
from collectors.syllabus_emails import TO_READ_FILE, collect_syllabus_emails
from combine_data import combine_data


def run_pipeline() -> None:
    collect_catalog()
    collect_professors()
    collect_directory()
    collect_grades()
    collect_rmp()
    collect_syllabi()
    collect_bluebook()

    combine_data()
    # The emails on some syllabi are needed too: to match a professor to the directory, and to see
    # who teaches a section that lists several people.
    if json.loads(TO_READ_FILE.read_text()):
        collect_syllabus_emails()
        combine_data()


if __name__ == "__main__":
    run_pipeline()
