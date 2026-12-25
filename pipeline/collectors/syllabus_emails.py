"""Collects the emails on some professors' syllabi into data/raw_data/syllabus_emails.json.

    cd pipeline
    python3 -m collectors.syllabus_emails

combine_data.py needs these emails for two things: to match a professor to the directory when
their name isn't enough, and to see who teaches a section whose syllabus lists several people. It
lists those syllabi in data/syllabi_to_read.json. run_collectors.py then runs this and combines
again. After running combine_data.py by itself, do both by hand if it says there are syllabi to read.

One syllabus is read at a time. Each is saved as soon as it's read, so a run that stops can be
started again and only reads what's left.
"""

import json
import re
import time
from pathlib import Path

import requests
from bs4 import BeautifulSoup, Tag

from collectors.common_format import RAW_DIR, save

# A whole syllabus as one plain page. The code goes at the end.
URL = "https://utsa.simplesyllabus.com/api2/doc-html/"
EMAILS_FILE = "syllabus_emails.json"
TO_READ_FILE = RAW_DIR.parent / "syllabi_to_read.json"
SECONDS_BETWEEN = 5


def get_emails(page: BeautifulSoup) -> list[str]:
    """The emails in a syllabus's "Email Address:" fields, in lower case. There's one field for
    each instructor. An email in the text isn't read: it can be an assistant's or an office's."""
    emails: list[str] = []
    for label in page.find_all(class_="cell-name"):
        value: Tag | None = label.find_next_sibling(class_="cell-content")
        if "email" in label.getText().lower() and value is not None:
            emails += re.findall(r"[\w.+-]+@[\w.-]+\w", value.getText().lower())
    return emails


def open_syllabus(code: str) -> BeautifulSoup:
    """Opens one syllabus. If the site refuses, the error stops the run: it isn't asked again."""
    response: requests.Response = requests.get(URL + code, timeout=30)
    response.raise_for_status()
    return BeautifulSoup(response.content, "html.parser")


def collect_syllabus_emails(to_read_file: Path = TO_READ_FILE) -> None:
    codes: list[str] = json.loads(to_read_file.read_text())
    saved_file: Path = RAW_DIR / EMAILS_FILE
    emails: dict[str, list[str]] = {}
    if saved_file.exists():
        emails = json.loads(saved_file.read_text())

    unread: list[str] = [code for code in codes if code not in emails]
    for number, code in enumerate(unread, start=1):
        emails[code] = get_emails(open_syllabus(code))
        save(emails, EMAILS_FILE)
        print(f"syllabus {number} of {len(unread)}: {len(emails[code])} emails")
        if number < len(unread):
            time.sleep(SECONDS_BETWEEN)


if __name__ == "__main__":
    collect_syllabus_emails()
