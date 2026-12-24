"""Checks that blue_book.py searches Bluebook and reads its pages right. Nothing here goes online:
the two pages in fixtures/ are real ones from bluebook.utsa.edu, saved on 2026-12-23, and the
small pages are made here.
"""

import json
from concurrent.futures import ThreadPoolExecutor
from multiprocessing import Value
from pathlib import Path

import pytest
import requests
from bs4 import BeautifulSoup

from collectors import blue_book
from collectors.blue_book import (
    CURRENT_PAGE, FACULTY_BOX, LAST_PAGE, NEXT_BTN, SEARCH_TYPE, TOTAL_ROWS, WHICH_COURSES,
    Course, Professors, Section, Stopped,
    click, click_past_courses, collect_bluebook, is_chosen, keep_old_terms, open_bluebook, read_number, read_rows, scrape_data_chunk,
    scrape_professor, search_faculty,
)

FIXTURES = Path(__file__).parent / "fixtures"

# the page before any search
HOME = "bluebook_home.html"
# page 2 of 2 of the past courses of "Heaps, John"
RESULTS = "bluebook_results.html"

NAME = "Dunn, Christopher Mark"


def saved_page(filename):
    return BeautifulSoup((FIXTURES / filename).read_bytes(), "html.parser")


def made_page(sections=(), page=1, pages=1, total=0, search="FACULTY"):
    """A results page with one row for each section of PHY 1951 in Spring 2026."""
    rows = "".join(f"""<table class="infoTable"><tr>
        <td style="width: 60px;">Spr 2026</td><td style="width: 85px;"><span>PHY 1951</span>.{section}</td>
        <td style="width: 180px;">Physics I Lab</td><td style="width: 130px;">{NAME}</td>
        <td style="width: 120px;">4.5 / 5.0 <i>19 students responded</i></td>
        <td style="width: 115px; vertical-align: middle">n/a</td></tr></table>""" for section in sections)
    return f"""<form id="aspnetForm">
        <input type="radio" name="{SEARCH_TYPE}" value="{search}" checked>
        <input type="radio" name="{SEARCH_TYPE}" value="{'SUBJECT' if search == 'FACULTY' else 'FACULTY'}">
        <input type="hidden" name="{CURRENT_PAGE}" value="{page}">
        <input type="hidden" name="{LAST_PAGE}" value="{pages}">
        <input type="hidden" name="{TOTAL_ROWS}" value="{total}">{rows}</form>"""


class FakeSession(requests.Session):
    """Stands in for a visit to Bluebook. Gives its answers in order, and keeps what was sent.
    An answer is a page, or the number of an error."""

    def __init__(self, *answers):
        super().__init__()
        self.answers = list(answers)
        self.sent = []

    def post(self, url, data=None, json=None, **options):
        self.sent.append(data)
        answer = self.answers.pop(0)
        response = requests.Response()
        response.status_code = answer if isinstance(answer, int) else 200
        response._content = b"" if isinstance(answer, int) else answer.encode()
        return response


def has_stopped():
    return blue_book.stopped is not None and blue_book.stopped.value == 1


def home_page():
    return BeautifulSoup(made_page(), "html.parser")


@pytest.fixture(autouse=True)
def no_waiting(monkeypatch):
    monkeypatch.setattr(blue_book, "SECONDS_BETWEEN", 0)


@pytest.fixture
def visits(monkeypatch):
    """Runs a worker on fake visits: each time it opens Bluebook, it gets the next one."""
    monkeypatch.setattr(blue_book, "progress", Value("i", 0))
    monkeypatch.setattr(blue_book, "run_start", 0.0)
    monkeypatch.setattr(blue_book, "stopped", Value("i", 0))

    def use(*sessions):
        waiting = list(sessions)
        monkeypatch.setattr(blue_book, "open_bluebook", lambda: (waiting.pop(0), home_page()))
        return waiting

    return use


def test_rows_are_read_from_a_real_page():
    data = {}
    keys = read_rows(saved_page(RESULTS), data)

    assert len(keys) == 20
    assert list(data) == ["Heaps, John Sheldon"]
    courses = data["Heaps, John Sheldon"]["courses"]
    assert courses["CS 3443"] == {"title": "Application Programming", "sections": [
        {"term": "Spring 2024", "section": "004", "instructorEvaluation": 4.7, "courseEvaluation": 4.5},
    ]}
    # a section with no scores
    assert {"term": "Summer 2024", "section": "BAT", "instructorEvaluation": None, "courseEvaluation": None} in (
        courses["CS 2124"]["sections"]
    )


def test_page_numbers_are_read_from_a_real_page():
    page = saved_page(RESULTS)
    assert [read_number(page, name) for name in (CURRENT_PAGE, LAST_PAGE, TOTAL_ROWS)] == [2, 2, 40]
    assert is_chosen(page, WHICH_COURSES, "PAST") is True
    assert is_chosen(page, WHICH_COURSES, "ALL") is False
    assert is_chosen(saved_page(HOME), WHICH_COURSES, "PAST") is None


def test_a_click_sends_the_form_the_way_a_browser_does():
    session = FakeSession(made_page())
    page = saved_page(RESULTS)
    click(session, page, NEXT_BTN)

    [sent] = session.sent
    assert sent["__EVENTTARGET"] == NEXT_BTN
    assert sent["__VIEWSTATE"] == page.find(id="__VIEWSTATE")["value"]
    assert sent[FACULTY_BOX] == "Heaps, John"
    assert sent[WHICH_COURSES] == "PAST"  # the chosen one, not the last one on the page
    assert NEXT_BTN not in sent  # buttons aren't sent as boxes


def test_a_search_is_by_faculty_name():
    session = FakeSession(made_page())
    search_faculty(session, saved_page(HOME), "Heaps, John")
    assert session.sent[0][SEARCH_TYPE] == "FACULTY"
    assert session.sent[0][FACULTY_BOX] == "Heaps, John"


def test_a_search_that_did_not_go_through_is_an_error():
    with pytest.raises(ValueError):
        search_faculty(FakeSession(made_page(search="SUBJECT")), home_page(), NAME)


def test_past_courses_are_picked_when_they_are_not_already():
    page = saved_page(RESULTS)
    session = FakeSession(made_page())
    click_past_courses(session, page)
    assert session.sent == []

    del page.find("input", attrs={"name": WHICH_COURSES, "value": "PAST"})["checked"]
    click_past_courses(session, page)
    assert session.sent[0][WHICH_COURSES] == "PAST"
    assert session.sent[0]["__EVENTTARGET"] == WHICH_COURSES + "$2"


def test_searching_goes_on_until_every_different_row_is_found():
    # The first time, 4 rows are read and the site says 4, but 002 came twice and 003 never did.
    # The second time it's 002 that's missing, so it takes both to see them all
    session = FakeSession(
        made_page(["001", "002"], page=1, pages=2, total=4),
        made_page(["002", "004"], page=2, pages=2, total=4),
        made_page(["001", "003"], page=1, pages=2, total=4),
        made_page(["003", "004"], page=2, pages=2, total=4),
    )
    data = {}
    assert scrape_professor(session, home_page(), data, NAME)
    sections = data[NAME]["courses"]["PHY 1951"]["sections"]
    assert sorted(s["section"] for s in sections) == ["001", "002", "003", "004"]
    assert session.answers == []


def test_a_professor_still_missing_rows_is_listed(visits):
    visits(FakeSession(*[made_page(["001"], total=2)] * 10))
    data, failed, short = scrape_data_chunk(1, [NAME], 1)
    assert (list(data), failed, short) == ([NAME], [], [NAME])


def test_a_refusal_is_not_asked_again_and_stops_every_worker(visits):
    session = FakeSession(403)
    unused = visits(session, FakeSession())
    with pytest.raises(requests.HTTPError):
        scrape_data_chunk(1, [NAME, "Heaps, John"], 2)
    assert len(session.sent) == 1
    assert len(unused) == 1  # it didn't open Bluebook again
    assert has_stopped()

    other_worker = FakeSession()
    visits(other_worker)
    scrape_data_chunk(2, [NAME], 2)
    assert other_worker.sent == []


def test_a_refusal_while_retrying_stops_the_run_too(visits):
    visits(FakeSession(500), FakeSession(403))
    with pytest.raises(requests.HTTPError):
        scrape_data_chunk(1, [NAME, "Heaps, John"], 2)
    assert has_stopped()


def test_another_error_is_tried_once_more(visits):
    visits(FakeSession(500), FakeSession(made_page(["001"], total=1)))
    data, failed, short = scrape_data_chunk(1, [NAME], 1)
    assert (list(data), failed, short) == ([NAME], [], [])


def test_a_professor_that_fails_twice_is_listed_and_the_rest_go_on(visits):
    visits(FakeSession(500), FakeSession(500, made_page(["001"], total=1)))
    data, failed, short = scrape_data_chunk(1, ["Heaps, John", NAME], 2)
    assert (list(data), failed, short) == ([NAME], ["Heaps, John"], [])


def test_a_worker_stops_in_the_middle_of_a_professor(visits):
    class LastPage(FakeSession):
        def post(self, *sent, **options):
            assert blue_book.stopped is not None
            blue_book.stopped.value = 1  # another worker is refused while this one waits
            return super().post(*sent, **options)

    session = LastPage(made_page(["001"], page=1, pages=2, total=2), made_page(["002"], page=2, pages=2, total=2))
    visits(session)
    scrape_data_chunk(1, [NAME, "Heaps, John"], 2)
    assert len(session.sent) == 1


def test_a_worker_that_starts_after_a_stop_does_not_open_bluebook(monkeypatch):
    monkeypatch.setattr(blue_book, "stopped", Value("i", 1))
    monkeypatch.setattr(requests, "Session", lambda: pytest.fail("It opened Bluebook"))
    with pytest.raises(Stopped):
        open_bluebook()


# a page whose column of names has another width
CHANGED = made_page(["001"], total=1).replace("width: 130px;", "width: 140px;")


def test_a_page_that_changed_stops_the_run(visits):
    visits(FakeSession(CHANGED), FakeSession(CHANGED))
    with pytest.raises(ValueError, match="width: 130px"):
        scrape_data_chunk(1, [NAME, "Heaps, John"], 2)
    assert has_stopped()


def test_a_page_that_is_wrong_only_once_does_not(visits):
    visits(FakeSession(CHANGED), FakeSession(made_page(["001"], total=1)))
    data, failed, short = scrape_data_chunk(1, [NAME], 1)
    assert (list(data), failed, short) == ([NAME], [], [])


def test_rows_that_can_not_be_found_are_an_error():
    session = FakeSession(made_page(total=40))
    with pytest.raises(ValueError, match="40 rows"):
        scrape_professor(session, home_page(), {}, NAME)
    assert len(session.sent) == 1  # it doesn't try 10 times


def test_a_run_that_finds_nobody_saves_nothing(tmp_path, monkeypatch):
    (tmp_path / "grade_distribution_data.json").write_text(json.dumps({NAME: {}}))
    saved = tmp_path / "bluebook_data.json"
    saved.write_text("{}")
    monkeypatch.setattr(blue_book, "RAW_DIR", tmp_path)
    monkeypatch.setattr("collectors.common_format.RAW_DIR", tmp_path)
    monkeypatch.setattr(blue_book, "ProcessPoolExecutor", ThreadPoolExecutor)
    for name in ("progress", "run_start", "stopped"):  # the run sets these, so put them back after
        monkeypatch.setattr(blue_book, name, None)

    monkeypatch.setattr(blue_book, "scrape_data_chunk", lambda *_: ({}, [], []))
    with pytest.raises(ValueError, match="nothing was saved"):
        collect_bluebook(workers=1)
    assert saved.read_text() == "{}"

    found: Professors = {NAME: {"courses": {}}}
    monkeypatch.setattr(blue_book, "scrape_data_chunk", lambda *_: (found, [], []))
    monkeypatch.setattr(blue_book, "merge", lambda total, chunk: total.update(chunk))
    collect_bluebook(workers=1)
    assert json.loads(saved.read_text()) == found


def test_terms_bluebook_dropped_are_kept():
    def section(term: str, score: float) -> Section:
        return {"term": term, "section": "001", "instructorEvaluation": score, "courseEvaluation": score}

    def course(*sections: Section) -> Course:
        return {"title": "Physics I Lab", "sections": list(sections)}

    data: Professors = {NAME: {"courses": {"PHY 1951": course(section("Fall 2026", 4.0), section("Spring 2026", 4.6))}}}
    saved: Professors = {
        NAME: {"courses": {
            # Spring 2026 is still listed, so its new score is the one to keep
            "PHY 1951": course(section("Spring 2026", 4.5), section("Fall 2023", 4.1)),
            "PHY 1971": course(section("Fall 2023", 4.2)),
        }},
        "Heaps, John Sheldon": {"courses": {"CS 1083": course(section("Fall 2023", 4.3))}},
        "Ye, Zhongxia": {"courses": {"ACC 2013": course(section("Spring 2026", 4.4))}},
    }
    keep_old_terms(data, saved)

    assert data == {
        NAME: {"courses": {
            "PHY 1951": course(section("Fall 2026", 4.0), section("Spring 2026", 4.6), section("Fall 2023", 4.1)),
            "PHY 1971": course(section("Fall 2023", 4.2)),
        }},
        "Heaps, John Sheldon": {"courses": {"CS 1083": course(section("Fall 2023", 4.3))}},
    }
