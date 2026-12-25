"""Where the files combine_data.py reads and writes are."""

from pathlib import Path

from collectors.common_format import RAW_DIR

DATA_DIR = Path(__file__).resolve().parents[2] / "data"
PROFESSORS_FILE = DATA_DIR / "professors.json"
COMBINED_FILE = DATA_DIR / "combined_data.json"
# Names confirmed to be two different professors, written down by hand. See same_names.py.
SPLITS_FILE = DATA_DIR / "professor_splits.json"
REPORT_FILE = DATA_DIR / "same_name_report.md"
UNSURE_FILE = DATA_DIR / "unsure_matches.md"
# What collectors/syllabus_emails.py reads, and what it saves.
TO_READ_FILE = DATA_DIR / "syllabi_to_read.json"
SYLLABUS_EMAILS_FILE = RAW_DIR / "syllabus_emails.json"
