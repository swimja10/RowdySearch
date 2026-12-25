"""Checks how professors are matched to the directory and the faculty pages.

    .venv/bin/python -m pytest tests/pipeline

The names, departments and emails are real ones from those pages, except where a test says so.
"""

import pytest
from bs4 import BeautifulSoup

from combine import match_people
from collectors import syllabus_emails
from combine.match_people import Matcher, directory_people, faculty_people, write_unsure_report
from combine.professor_names import directory_key, email_key, faculty_key, match_key

COURSES = {
    "ACC 4163": "Department of Accounting",
    "CRJ 3013": "Department of Criminology and Criminal Justice",
    "COM 3523": "Department of Communication",
    "EGR 1343": "Department of Biomedical Engineering and Chemical Engineering",
    "GBA 3002": "Department of Management",
    "PSY 3523": "Department of Psychology",
    "ME 3293": "Department of Mechanical, Aerospace, and Industrial Engineering",
    "MS 3003": "Department of Operations and Analytics",
    "WRC 1013": "Writing Program",
}


@pytest.fixture(autouse=True)
def no_hand_lists(monkeypatch):
    """The tests don't change when somebody adds a name to matched_names.py."""
    monkeypatch.setattr(match_people, "SAME_PROFESSOR", {})
    monkeypatch.setattr(match_people, "OTHER_NAMES", {})
    for name in ("SOMEBODY_ELSE", "ONE_PERSON", "TWO_PEOPLE"):
        monkeypatch.setattr(match_people, name, set())


def professor(*syllabi, department=None):
    """A professor from their (course, term, syllabus code)s."""
    courses = {}
    for course, term, code in syllabi:
        semesters = courses.setdefault(course, {"semesters": {}})["semesters"]
        semesters.setdefault(term, []).append({"syllabusCode": code})
    return {"department": department, "courses": courses, "rmp": []}


def directory(*people):
    """The directory from (name, email, department)s."""
    listed = {}
    for name, email, department in people:
        listed.setdefault(department, {})[email or name] = {"name": name, "titles": []}
    return directory_people({"A college": listed})


def faculty(*people):
    """The faculty pages from (name, department)s."""
    departments = {}
    for name, department in people:
        departments.setdefault(department, {"faculty": {}})["faculty"][name] = {"title": "Lecturer"}
    return faculty_people({"A college": {"faculty": {}, "departments": departments}})


def matcher(professors, emails=None):
    names = {}
    for name in professors:
        names.setdefault(match_key(name), []).append(name)
    courses = {
        code: {"homes": [{"college": "A college", "department": department}]}
        for code, department in COURSES.items()
    }
    return Matcher(professors, names, courses, emails or {})


def matched(matches):
    """Who each professor was matched to: {"Robert Tillyer": ["Rob Tillyer, Ph.D."]}."""
    return {
        name: [person.name for person in people]
        for name, people in matches.directory.items()
    }


# ---------------------------------------------------------------- reading a name


@pytest.mark.parametrize("name, other_source", [
    ("O'Riordan, Adam", "Adam O’Riordan"),  # the grades, and Rate My Professors
    ("Cassill, J", "J. Aaron Cassill"),
    ("Arroyo, G", "Arroyo, G. Alberto"),  # the grades, and the faculty page
])
def test_an_apostrophe_or_an_initial_can_be_written_two_ways(name, other_source):
    assert match_key(name) == match_key(other_source)


@pytest.mark.parametrize("name, key", [
    ("Ram Krishnan, PhD", ("ram", "krishnan")),
    ("Robert De Lorenzo, MD, MSM, MSCI, FACEP", ("robert", "lorenzo")),
    ("Sylvia Fernández Quintanilla*", ("sylvia", "quintanilla")),
    ('Carlos Rodriguez aka "Rod Carlos Rodriguez"', ("carlos", "rodriguez")),
])
def test_a_directory_name_is_read_without_its_degrees(name, key):
    assert directory_key(name) == key


@pytest.mark.parametrize("name, key", [
    ("Agrawal, Sharad C.", ("sharad", "agrawal")),
    ("Allo, Jr., August J.", ("august", "allo")),
])
def test_a_faculty_page_name_is_read_without_its_suffix(name, key):
    assert faculty_key(name) == key


@pytest.mark.parametrize("email, key", [
    ("robert.tillyer@utsa.edu", ("robert", "tillyer")),
    ("adolph.delgado2@utsa.edu", ("adolph", "delgado")),
    ("aarroyo@utsa.edu", None),  # nothing says where the first name ends
])
def test_the_name_in_an_email(email, key):
    assert email_key(email) == key


def test_somebody_in_two_departments_is_one_person():
    entry = ("Benjamin Anderson", "benjamin.anderson@utsa.edu")
    people = directory((*entry, "Computer Science"), (*entry, "Information Systems"))
    assert [person.departments for person in people] == [["Computer Science", "Information Systems"]]


# ---------------------------------------------------------------- matching


def test_a_person_has_their_colleges_and_titles():
    # Wenbo Wu is listed under an office and a department, with the same titles.
    titles = ["Graham Weston Endowed Professor", "Associate Professor"]
    entry = {"wenbo.wu@utsa.edu": {"name": "Wenbo Wu, Ph.D.", "titles": titles}}
    places = {"Faculty Success and Research": entry, "Operations and Analytics": entry}
    (person,) = directory_people({"Carlos Alvarez College of Business": places})
    assert person.departments == ["Faculty Success and Research", "Operations and Analytics"]
    assert person.colleges == ["Carlos Alvarez College of Business"] * 2
    assert person.titles == titles * 2
    (person,) = faculty(("Wu, Wenbo", "Department of Operations and Analytics"))
    assert person.titles == ["Lecturer"]


def test_a_nickname_is_found_by_the_email():
    matches = matcher({"Robert Tillyer": professor(("CRJ 3013", "Fall 2026", None))}).match(
        directory(("Rob Tillyer, Ph.D.", "robert.tillyer@utsa.edu", "Criminology and Criminal Justice")),
        # The faculty page has the nickname too, and no email.
        faculty(("Tillyer, Rob", "Department of Criminology and Criminal Justice")),
    )
    assert matched(matches) == {"Robert Tillyer": ["Rob Tillyer, Ph.D."]}
    assert [person.name for person in matches.faculty["Robert Tillyer"]] == ["Tillyer, Rob"]


def test_a_shared_name_goes_to_the_one_in_that_department():
    professors = {
        "Carlos Montoya Rodriguez": professor(("EGR 1343", "Fall 2024", None)),
        "Carlos Rodriguez": professor(("WRC 1013", "Fall 2026", None)),
    }
    pages = faculty(("Rodriguez, Carlos E.", "Writing Program"))
    assert list(matcher(professors).match([], pages).faculty) == ["Carlos Rodriguez"]

    # In a department neither teaches in, it could be either one.
    matches = matcher(professors).match([], faculty(("Rodriguez, Carlos E.", "Department of Music")))
    assert matches.faculty == {}
    assert matches.counts["faculty pages"] == {"matched": 0, "unsure": 1, "nobody": 0}


def test_two_people_with_one_name_on_the_faculty_pages_each_get_their_own():
    # Both Jennifer Smiths are "Smith, Jennifer" there. The departments are made up.
    matches = matcher({
        "Jennifer Smith": professor(("COM 3523", "Fall 2026", None)),
        "Jennifer Alison Smith": professor(("PSY 3523", "Fall 2026", None)),
    }).match([], faculty(("Smith, Jennifer", "Department of Communication"), ("Smith, Jennifer", "Department of Psychology")))
    assert {name: [person.departments for person in people] for name, people in matches.faculty.items()} == {
        "Jennifer Smith": [["Department of Communication"]],
        "Jennifer Alison Smith": [["Department of Psychology"]],
    }


def test_somebody_with_no_sections_is_left_out():
    matches = matcher({}).match(directory(("Taylor Eighmy, Ph.D.", "president@utsa.edu", "Office")), [])
    assert matched(matches) == {}
    assert matches.counts["directory"] == {"matched": 0, "unsure": 0, "nobody": 1}


BOONE = {"Jeffery Boone": professor(("ACC 4163", "Fall 2026", "knt3pfw3d"), ("ACC 4163", "Fall 2025", "older"))}
JEFF = directory(("Jeff Boone, PhD", "jeff.boone@utsa.edu", "Accounting"))


def test_only_the_newest_syllabus_of_an_unsure_professor_is_read():
    matches = matcher(BOONE).match(JEFF, [])
    assert matched(matches) == {}
    assert matches.to_read == ["knt3pfw3d"]
    # One that was read isn't read again, even when there's a newer one.
    assert matcher(BOONE, {"older": []}).match(JEFF, []).to_read == []


def test_a_similar_name_in_another_department_is_not_asked_about():
    # Made up: a Boone in a department the professor doesn't teach in.
    people = directory(("Jeff Boone, PhD", "jeff.boone@utsa.edu", "Music"))
    matches = matcher(BOONE).match(people, [])
    assert (matches.unsure, matches.to_read) == ([], [])


def test_the_email_on_a_syllabus_settles_it():
    # Made up: Boone's syllabus has the directory's email.
    matches = matcher(BOONE, {"knt3pfw3d": ["jeff.boone@utsa.edu"]}).match(JEFF, [])
    assert matched(matches) == {"Jeffery Boone": ["Jeff Boone, PhD"]}
    assert matches.unsure == []


def test_a_different_email_settles_nothing():
    matches = matcher(BOONE, {"knt3pfw3d": ["jeffery.boone@utsa.edu"]}).match(JEFF, [])
    assert matched(matches) == {}
    assert [each.professor for each in matches.unsure] == ["Jeffery Boone"]


def test_a_new_surname_is_matched_by_email_but_never_asked_about():
    professors = {"Brenya Buchalski": professor(("PSY 3523", "Fall 2026", "8sf38fyc3"))}
    people = directory(("Brenya Twumasi, J.D.", "brenya.twumasi@utsa.edu", "Psychology"))
    matches = matcher(professors).match(people, [])
    # Only a first name in common, so a person isn't asked. The syllabus is still read.
    assert (matches.unsure, matches.to_read) == ([], ["8sf38fyc3"])

    matches = matcher(professors, {"8sf38fyc3": ["brenya.twumasi@utsa.edu"]}).match(people, [])
    assert matched(matches) == {"Brenya Buchalski": ["Brenya Twumasi, J.D."]}


def test_an_email_of_somebody_with_another_name_is_not_used():
    # Made up: the syllabus lists the other instructor of the class.
    people = directory(("Kelly Suter", "kelly.suter@utsa.edu", "Accounting"))
    matches = matcher(BOONE, {"knt3pfw3d": ["kelly.suter@utsa.edu"]}).match(people, [])
    assert matched(matches) == {}


# ---------------------------------------------------------------- settled by hand


def test_a_name_settled_by_hand(monkeypatch):
    monkeypatch.setattr(match_people, "OTHER_NAMES", {"Jeffery Boone": ["Jeff Boone"]})
    assert matched(matcher(BOONE).match(JEFF, [])) == {"Jeffery Boone": ["Jeff Boone, PhD"]}


def test_somebody_else_is_not_asked_about_again(monkeypatch):
    monkeypatch.setattr(match_people, "SOMEBODY_ELSE", {"Jeffery Boone"})
    matches = matcher(BOONE).match(JEFF, [])
    assert (matched(matches), matches.unsure, matches.to_read) == ({}, [], [])


KARIMI = {"Amir Karimi": professor(("MS 3003", "Fall 2026", "xftrze850"), ("ME 3293", "Fall 2025", "5zzmu7ryl"))}
TWO_KARIMIS = [
    ("Amir Karimi, PhD", "a.karimi@utsa.edu", "Operations and Analytics"),
    ("Amir Karimi, Ph.D.", "amir.karimi@utsa.edu", "Mechanical, Aerospace, & Industrial Engineering"),
]


def test_two_entries_for_one_professor_are_not_guessed():
    matches = matcher(KARIMI).match(directory(*TWO_KARIMIS), [])
    assert matched(matches) == {}
    assert [each.professor for each in matches.unsure] == ["Amir Karimi"]
    # Two people usually teach different subjects, so one syllabus of each is read.
    assert matches.to_read == ["5zzmu7ryl", "xftrze850"]


def test_two_people_are_matched_to_nobody(monkeypatch):
    monkeypatch.setattr(match_people, "TWO_PEOPLE", {"Amir Karimi"})
    pages = faculty(("Karimi, Amir", "Department of Operations and Analytics"))
    # Even when the directory only has one of them.
    matches = matcher(KARIMI).match(directory(TWO_KARIMIS[0]), pages)
    assert (matched(matches), matches.faculty, matches.unsure) == ({}, {}, [])


def test_one_person_listed_twice_has_both_entries(monkeypatch):
    monkeypatch.setattr(match_people, "ONE_PERSON", {"Charles Wright"})
    professors = {"Charles Wright": professor(("COM 3523", "Summer 2026", None), ("GBA 3002", "Fall 2026", None))}
    matches = matcher(professors).match(directory(
        ("Charles Wright, M.A., SPHR", "charles.wright@utsa.edu", "Communication"),
        ("Charles Ernest Wright", None, "Management"),
    ), [])
    assert matched(matches) == {"Charles Wright": ["Charles Wright, M.A., SPHR", "Charles Ernest Wright"]}


def test_a_hand_list_with_an_unknown_professor_stops_the_run(monkeypatch):
    monkeypatch.setattr(match_people, "ONE_PERSON", {"Jeffrey Boone"})
    with pytest.raises(ValueError, match="Jeffrey Boone"):
        matcher(BOONE)


def test_a_professor_with_two_names_has_to_be_a_professor(monkeypatch):
    monkeypatch.setattr(match_people, "SAME_PROFESSOR", {"Jeffrey Boone": ["Jeff Boone"]})
    with pytest.raises(ValueError, match="Jeffrey Boone"):
        matcher(BOONE)


def test_the_report_has_what_it_takes_to_decide(tmp_path):
    boone = matcher(BOONE, {"knt3pfw3d": ["jeffery.boone@utsa.edu"]})
    path = tmp_path / "unsure_matches.md"
    assert write_unsure_report(path, boone.match(JEFF, []).unsure, boone) == 1
    report = path.read_text()
    assert "- Directory: Jeff Boone, PhD, Accounting (jeff.boone@utsa.edu)" in report
    assert "https://utsa.simplesyllabus.com/en-US/doc/knt3pfw3d (jeffery.boone@utsa.edu)" in report


# ---------------------------------------------------------------- the emails on a syllabus


def test_only_the_email_field_of_a_syllabus_is_read():
    # Copied from Amir Karimi's MBA 5413 syllabus. The assistant and the email in the text are made up.
    page = BeautifulSoup("""
        <div class="text-cell"><span class="cell-name"> Instructor Name: </span><!-- -->
        <span class="cell-content"> Amir Karimi </span></div>
        <div class="text-cell"><span class="cell-name"> Email Address: </span><!-- -->
        <span class="cell-content"> A.Karimi@utsa.edu </span></div>
        <div class="text-cell"><span class="cell-name"> Teaching Assistant: </span><!-- -->
        <span class="cell-content"> assistant@utsa.edu </span></div>
        <p>For help, write to tutoring@utsa.edu.</p>
    """, "html.parser")
    assert syllabus_emails.get_emails(page) == ["a.karimi@utsa.edu"]


def test_a_refused_syllabus_stops_the_run_and_keeps_the_rest(tmp_path, monkeypatch):
    asked = []

    def open_syllabus(code):
        asked.append(code)
        if code == "refused":
            raise RuntimeError("403")
        return BeautifulSoup("", "html.parser")

    monkeypatch.setattr(syllabus_emails, "open_syllabus", open_syllabus)
    monkeypatch.setattr(syllabus_emails, "RAW_DIR", tmp_path)
    monkeypatch.setattr("collectors.common_format.RAW_DIR", tmp_path)
    monkeypatch.setattr(syllabus_emails, "SECONDS_BETWEEN", 0)
    to_read = tmp_path / "to_read.json"
    to_read.write_text('["first", "refused", "third"]')
    with pytest.raises(RuntimeError):
        syllabus_emails.collect_syllabus_emails(to_read)
    assert asked == ["first", "refused"]
    assert (tmp_path / "syllabus_emails.json").read_text() == '{\n    "first": []\n}'
