"""Runs every collector and saves what each one finds in data/raw_data/.

    python3 pipeline/run_collectors.py

The order matters in two places: professors adds to the file that catalog saves, and
Bluebook searches the professors found in the grade data.

Run combine_data.py afterwards to turn what was collected into data/professors.json.
"""

from collectors.catalog import collect_catalog
from collectors.professors import collect_professors
from collectors.directory import collect_directory
from collectors.blue_book import collect_bluebook
from collectors.grade_distribution import collect_grades
from collectors.rmp import collect_rmp
from collectors.simple_syllabus import collect_syllabi

if __name__ == "__main__":
    collect_catalog()
    collect_professors()
    collect_directory()
    collect_grades()
    collect_rmp()
    collect_syllabi()
    collect_bluebook()
