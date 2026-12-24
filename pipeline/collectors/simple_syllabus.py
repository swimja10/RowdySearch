import math
import time
from collections.abc import Iterator
from concurrent.futures import ThreadPoolExecutor
from typing import Any, TypedDict

import requests

from collectors.common_format import save

URL = "https://utsa.simplesyllabus.com/api2/doc-library-search"


class Section(TypedDict):
    term: str  # "Fall 2026"
    section: str  # "003"
    syllabusCode: str  # "3u2jp5ex9", the syllabus's code on the site


class Course(TypedDict):
    title: str  # "Introduction to African American Studies"
    sections: list[Section]


class Professor(TypedDict):
    name: str  # "Endia Hayes"
    courses: dict[str, Course]  # "AAS 2013" -> the course


# Simple Syllabus's id for the professor -> the professor.
# The id looks like "e0f17f4d-bd9a-4307-9e20-2216797e902a".
Professors = dict[str, Professor]


def get_page(status: str, page: int, attempts: int = 5) -> dict[str, Any]:
    for attempt in range(1, attempts + 1):
        try:
            response: requests.Response = requests.get(
                URL,
                params={"page": page, "term_statuses[]": status},
                timeout=30,
            )
            response.raise_for_status()
            return response.json()
        except requests.RequestException as error:
            if attempt == attempts:
                # out of tries: the error stops the whole run, and nothing is saved
                raise
            wait: int = 2**attempt
            print(
                f"{status} page {page + 1} failed ({type(error).__name__}), retrying in {wait}s"
            )
            time.sleep(wait)
    raise ValueError("attempts has to be at least 1")


def add_section(
    data: Professors,
    professor_id: str,
    professor_name: str,
    course_id: str,
    title: str,
    section_info: Section,
) -> None:
    # the first name and title seen are kept. The site lists the newest syllabi first,
    # so those are the newest
    professor: Professor = data.setdefault(
        professor_id, {"name": professor_name, "courses": {}}
    )
    course: Course = professor["courses"].setdefault(
        course_id, {"title": title, "sections": []}
    )
    # the same syllabus read twice is added once
    if section_info not in course["sections"]:
        course["sections"].append(section_info)


def read_page(api_page: dict[str, Any], data: Professors) -> None:
    for item in api_page["items"]:
        # one item is one syllabus: its "title" is the course and section, like
        # "CS 1083 001", its "sub_title" is the course's name, and its "editors" are
        # the people on it, usually its professors
        title_words: list[str] = item["title"].split()
        if len(title_words) < 3:
            print(f"Skipped odd title: {item['title']}")
            continue

        course_id: str = f"{title_words[0]} {title_words[1]}"
        section_info: Section = {
            "term": item["term_name"],
            "section": title_words[2],
            "syllabusCode": item["code"],
        }

        for editor in item["editors"]:
            add_section(
                data,
                editor["entity_id"],
                editor["full_name"],
                course_id,
                item["sub_title"],
                section_info,
            )


def read_all_pages(status: str, data: Professors, workers: int = 4) -> None:
    # The site counts pages from 0, and the messages count them from 1. The first page
    # is read on its own to learn how many pages there are.
    first: dict[str, Any] = get_page(status, 0)
    pagination: dict[str, int] = first["pagination"]
    pages: int = math.ceil(pagination["total"] / pagination["page_size"])
    read_page(first, data)
    print(f"{status} page 1 of {pages}")

    with ThreadPoolExecutor(max_workers=workers) as pool:
        # the threads only download. pool.map hands the pages back in order, and they
        # are read here one at a time, so only this loop changes data
        results: Iterator[dict[str, Any]] = pool.map(
            lambda page: get_page(status, page), range(1, pages)
        )
        # page 1 was read above, so these are pages 2 and on
        for page, api_page in enumerate(results, start=2):
            read_page(api_page, data)

            if page % 50 == 0 or page == pages:
                print(f"{status} page {page} of {pages}")


def collect_syllabi() -> None:
    data: Professors = {}
    start: float = time.perf_counter()

    # current first: it has the newest term, and historic has every term before it
    read_all_pages("current", data)
    read_all_pages("historic", data)

    save(data, "simple_syllabus_data.json")
    print("Simple syllabus is done!")
    print(f"Took {time.perf_counter() - start:.1f}s\n")


if __name__ == "__main__":
    collect_syllabi()
