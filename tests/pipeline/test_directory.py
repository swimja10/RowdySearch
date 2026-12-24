"""Checks that directory.py reads directory pages right. Nothing here goes online:
every page is a real one from UTSA's sites, saved in fixtures/ on 2026-11-27.
"""

from pathlib import Path

from bs4 import BeautifulSoup

from collectors.directory import add_people, get_directory_links, has_people

FIXTURES = Path(__file__).parent / "fixtures"

# Each page is here for what it has. The address is where it was saved from.

# the page that links to every college's directory
# https://www.utsa.edu/about/directories/
PARENT = "directory_parent.html"
# an ordinary directory: three departments, and one person with no profile page
# https://uc.utsa.edu/faculty/
UNIVERSITY_COLLEGE = "directory_university_college.html"
# faculty and staff under their own headings, people with no email, mail links
# that are written wrong, and one empty card
# https://klesse.utsa.edu/faculty/
ENGINEERING = "directory_engineering.html"
# a page whose cards have no department label
# https://honors.utsa.edu/about/staff.html
HONORS = "directory_honors.html"
# a health science directory, which is built another way and has no cards
# https://directory.uthscsa.edu/?school=3721
PUBLIC_HEALTH = "directory_public_health.html"

ARCHITECTURE = "School of Architecture + Planning"
CIVIL = "School of Civil & Environmental Engineering, and Construction Management"


def saved_page(filename):
    with open(FIXTURES / filename, "rb") as f:
        return BeautifulSoup(f.read(), "html.parser")


def read_departments(filename):
    departments = {}
    add_people(departments, saved_page(filename))
    return departments


def test_faculty_links_are_found_with_their_college():
    links = get_directory_links(saved_page(PARENT))

    assert len(links) == 11
    assert ("College of Sciences", "https://sciences.utsa.edu/faculty/") in links
    assert ("Honors College", "https://honors.utsa.edu/about/staff.html") in links


def test_staff_and_student_links_are_left_out():
    addresses = []
    for college_name, link in get_directory_links(saved_page(PARENT)):
        addresses.append(link)

    # "Staff Directory" of the College of AI, Cyber and Computing
    assert "https://caicc.utsa.edu/about/staff.html" not in addresses
    # "Student Directory" of the Graduate School of Biomedical Sciences
    assert "https://directory.uthscsa.edu/?school=6" not in addresses


def test_page_with_cards_has_people():
    assert has_people(saved_page(UNIVERSITY_COLLEGE))


def test_page_built_another_way_has_no_people():
    assert not has_people(saved_page(PUBLIC_HEALTH))
    assert read_departments(PUBLIC_HEALTH) == {}


def test_departments_are_found_with_their_people():
    departments = read_departments(UNIVERSITY_COLLEGE)

    assert set(departments) == {
        "Academic Introduction & Strategies",
        "Multidisciplinary Studies",
        "Writing Program Faculty",
    }
    assert len(departments["Academic Introduction & Strategies"]) == 18
    assert len(departments["Multidisciplinary Studies"]) == 11
    assert len(departments["Writing Program Faculty"]) == 31


def test_person_is_read_in_full():
    people = read_departments(UNIVERSITY_COLLEGE)["Academic Introduction & Strategies"]

    assert people["christian.amos@utsa.edu"] == {
        "name": "Christian Amos",
        "titles": ["Assistant Professor of Practice"],
        "group": "",
        "profile": "https://uc.utsa.edu/faculty/profiles/amos-christian.html",
    }


def test_person_with_no_profile_page():
    people = read_departments(UNIVERSITY_COLLEGE)["Multidisciplinary Studies"]

    assert people["cynthia.marroquin@utsa.edu"]["name"] == "Cynthia Marroquin"
    assert people["cynthia.marroquin@utsa.edu"]["profile"] is None


def test_group_is_what_the_heading_adds_to_the_department():
    people = read_departments(ENGINEERING)[ARCHITECTURE]

    # under the heading "School of Architecture + Planning Faculty"
    assert people["garet.ammerman@utsa.edu"]["group"] == "Faculty"
    # under the heading "School of Architecture + Planning Staff"
    assert people["debbie.bearden@utsa.edu"]["group"] == "Staff"


def test_every_title_is_read():
    people = read_departments(ENGINEERING)[ARCHITECTURE]

    assert people["garet.ammerman@utsa.edu"]["titles"] == [
        "Associate Professor of Instruction",
        "Assistant Director of School of Architecture + Planning",
        "NCARB Licensing Advisor",
    ]


def test_email_is_in_lower_case():
    people = read_departments(ENGINEERING)[ARCHITECTURE]

    # the page writes "Cassie.Alford@utsa.edu"
    assert "cassie.alford@utsa.edu" in people
    assert "Cassie.Alford@utsa.edu" not in people


def test_space_around_the_email_is_taken_off():
    people = read_departments(ENGINEERING)[CIVIL]

    # the page writes " ibukun.awolusi@utsa.edu", with a space in front
    assert people["ibukun.awolusi@utsa.edu"]["name"] == "Ibukun Awolusi, Ph.D."


def test_person_with_no_email_goes_under_their_name():
    people = read_departments(ENGINEERING)[ARCHITECTURE]

    assert people["Patrick Duhirwe, Ph.D."]["titles"] == ["Postdoctoral Fellow"]


def test_web_address_in_the_mail_link_is_not_an_email():
    people = read_departments(ENGINEERING)["Electrical Engineering"]

    # the page writes "https://ceid.utsa.edu/yjoo/" where the email should be
    assert people["Youngjoong Joo"]["titles"] == ["Professor of Instruction"]


def test_card_with_no_name_is_left_out():
    page = saved_page(ENGINEERING)
    departments = read_departments(ENGINEERING)
    people_read = 0
    for people in departments.values():
        people_read += len(people)

    # the page has 232 cards, and 1 of them is an empty placeholder
    assert len(page.find_all(class_="profile-card")) == 232
    assert people_read == 231


def test_page_with_no_department_labels_uses_its_heading():
    departments = read_departments(HONORS)

    assert set(departments) == {"Meet the Staff"}
    assert len(departments["Meet the Staff"]) == 40
    assert departments["Meet the Staff"]["justice.acosta@utsa.edu"]["group"] == ""


def test_reading_same_page_twice_adds_no_duplicates():
    departments = {}
    add_people(departments, saved_page(UNIVERSITY_COLLEGE))
    add_people(departments, saved_page(UNIVERSITY_COLLEGE))

    assert len(departments["Academic Introduction & Strategies"]) == 18
    assert len(departments["Multidisciplinary Studies"]) == 11
    assert len(departments["Writing Program Faculty"]) == 31
