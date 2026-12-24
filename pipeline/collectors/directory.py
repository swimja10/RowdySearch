"""Collects the people UTSA's colleges list in their public directories into
data/raw_data/directory_data.json.

    cd pipeline
    python3 -m collectors.directory

https://www.utsa.edu/about/directories/ links to one directory page per college, and
every person on a directory page is one card. The file this makes:

    college -> department -> email -> person

A person listed in two departments is in both, under the same email.
"""

import time
from typing import TypedDict

import requests
from bs4 import BeautifulSoup, Tag

from collectors.common_format import save
from collectors.must_find import must_find

DIRECTORIES_PAGE = "https://www.utsa.edu/about/directories/"


class Person(TypedDict):
    """One person as their college's directory lists them."""

    name: str  # "Ram Krishnan, PhD"
    titles: list[str]  # ["Professor", "Department Chair"]
    # What the heading above them says after the department: "Faculty", "Staff",
    # "Department Staff", "Emeritus Faculty", "Doctoral Students". Empty when the
    # heading is only the department.
    group: str
    profile: str | None  # the link to their profile page


# The people of one department: "first.last@utsa.edu" -> the person.
# A person with no email goes under their name instead.
People = dict[str, Person]
Departments = dict[str, People]  # "Computer Science" -> its people
Directory = dict[str, Departments]  # "College of Sciences" -> its departments


def open_page(link: str) -> BeautifulSoup:
    """Opens one page. link is a whole address, like "https://uc.utsa.edu/faculty/"."""
    response: requests.Response = requests.get(link, timeout=30)
    response.raise_for_status()
    time.sleep(0.2)  # a short pause, let us be nice :)))
    return BeautifulSoup(response.content, "html.parser")


def clean(text: str) -> str:
    """Turns line breaks, double spaces and non-breaking spaces into single spaces."""
    return " ".join(text.split())


def get_directory_links(directories_page: BeautifulSoup) -> list[tuple[str, str]]:
    """Every faculty directory the page links to, as (college name, link)."""
    links: list[tuple[str, str]] = []

    # each college is one <article class="listing">: its name is in the <h3>,
    # and its links are under it
    for listing in directories_page.find_all("article", class_="listing"):
        college_name: str = clean(must_find(listing, "h3").getText())
        for link in listing.find_all("a"):
            # "Faculty Directory" and "Faculty and Staff Directory" are read.
            # "Staff Directory", "Student Directory" and the others are not.
            if "faculty" in link.getText().lower():
                links.append((college_name, str(link["href"])))

    return links


def has_people(page: BeautifulSoup) -> bool:
    """True when the page has at least one person's card on it."""
    return page.find(class_="profile-card") is not None


def get_heading(card: Tag) -> str:
    """The heading a card sits under, like "Accounting Emeritus Faculty"."""
    # find_previous gives the nearest <h2> above the card on the page
    heading: Tag | None = card.find_previous("h2")
    if heading is None:
        raise ValueError("A card has no heading above it")
    return clean(heading.getText())


def get_department(card: Tag) -> str:
    """The department a card belongs to, like "Accounting"."""
    # each card carries its department in a label that the page keeps hidden
    # (d-none is the page's class for hidden things)
    label: Tag | None = card.find("span", class_="d-none")
    # the Honors College page has no labels, so its one heading is used instead
    if label is None:
        return get_heading(card)
    return clean(label.getText())


def get_email(card: Tag) -> str | None:
    """The email on a card, in lower case. None when the card has none."""
    mail_link: Tag | None = card.find("a", class_="mail-info")
    if mail_link is None:
        return None

    # the link's text is the email, written like "First.Last@utsa.edu"
    email: str = clean(mail_link.getText()).lower()
    # one card's mail link holds a web address where the email should be
    if "@" not in email:
        return None
    return email


def read_card(card: Tag, group: str) -> Person:
    """Reads one person's card."""
    name_line: Tag = must_find(card, class_="profile-card-name")
    # the name is a link only when the person has a profile page
    profile_link: Tag | None = name_line.find("a")
    profile: str | None = None
    if profile_link is not None and profile_link.has_attr("href"):
        profile = str(profile_link["href"])

    titles: list[str] = []
    for title in card.find_all(class_="profile-card-title"):
        titles.append(clean(title.getText()))

    person: Person = {
        "name": clean(name_line.getText()),
        "titles": titles,
        "group": group,
        "profile": profile,
    }
    return person


def add_people(departments: Departments, page: BeautifulSoup) -> None:
    """Adds every person the page lists to departments."""
    for card in page.find_all(class_="profile-card"):
        department_name: str = get_department(card)
        # the heading "Accounting Emeritus Faculty" in the department "Accounting"
        # gives "Emeritus Faculty"
        group: str = get_heading(card).removeprefix(department_name).strip()

        person: Person = read_card(card, group)
        # one card is an empty placeholder with no name on it
        if person["name"] == "":
            continue

        # the email is what tells two people with the same name apart
        email: str | None = get_email(card)
        key: str = person["name"]
        if email is not None:
            key = email

        if department_name not in departments:
            departments[department_name] = {}
        people: People = departments[department_name]

        # a page can list the same person twice in one department: the first is kept.
        # Two people with the same name and no email would be taken for one person too.
        if key in people:
            print(f"   listed twice in {department_name}: {key}")
            continue
        people[key] = person


def collect_directory() -> None:
    """Reads every college's directory and saves them all as directory_data.json."""
    directory: Directory = {}
    start: float = time.perf_counter()

    directories_page: BeautifulSoup = open_page(DIRECTORIES_PAGE)
    for college_name, link in get_directory_links(directories_page):
        page: BeautifulSoup = open_page(link)

        # the health science schools keep their directories on another site,
        # built another way, so no cards are found there
        if not has_people(page):
            print(f"no people on this page: {college_name} ({link})")
            continue

        print(f"{college_name}: {link}")
        # a college can have more than one faculty link: both go into the same college
        if college_name not in directory:
            directory[college_name] = {}
        add_people(directory[college_name], page)

    save(directory, "directory_data.json")

    people_count: int = 0
    for departments in directory.values():
        for people in departments.values():
            people_count += len(people)
    print("The directory is done!")
    print(
        f"{len(directory)} colleges | {people_count} people | "
        f"took {time.perf_counter() - start:.1f}s"
    )


if __name__ == "__main__":
    collect_directory()
