"""Checks the files in combine/ that choose titles, departments, who a section belongs to,
and a course's old codes.

    .venv/bin/python -m pytest tests/pipeline

It uses small made-up data, and for the old codes real catalog descriptions copied in. So it runs
in a moment and doesn't need the collected files.
"""

import base64
from collections import Counter

import pytest

from combine import same_names
from combine.build_professors import Combiner, main_department, split_cross_listed_title, taught_numbers
from combine.catalog_courses import (
    check_courses_listed, get_colleges, get_courses, get_moved_codes, unlisted_courses, without_courses,
)
from combine.course_codes import former_codes, former_titles
from combine.course_titles import abbreviates, full_titles, with_catalog_titles
from combine.match_people import Matches, Person
from combine.old_codes import KEPT, MOVED
from combine.professor_homes import (
    catalog_places, homes_named, professor_home, professor_titles, with_homes_and_titles,
)
from combine.same_names import find_same_names, write_report

# ---------------------------------------------------------------- titles


@pytest.mark.parametrize("short, long", [
    ("Intro to American Politics", "Introduction to American Politics"),
    ("Design Analysis of Algorithms", "Design and Analysis of Algorithms"),
    ("Intro-Comp Prog for Engineers", "Introduction to Computer Programming for Engineers"),
    ("Contemp Issues in ACC Practice", "Contemporary Issues in Accounting Practice"),
    ("Govt and Not-for-Profit Acct", "Governmental and Not-for-Profit Accounting"),
    ("Physics-Scientists&Engrs I Lab", "Physics for Scientists and Engineers I Laboratory"),
    ("Grt Bldgs & Cities of the Wrld", "Great Buildings and Cities of the World"),
])
def test_a_short_title_stands_for_its_long_one(short, long):
    assert abbreviates(short, long)
    assert not abbreviates(long, short)


@pytest.mark.parametrize("first, second", [
    ("Private Instruction: Bass", "Private Instruction: Bassoon"),  # two instruments
    ("Calculus I", "Calculus II"),  # a number is never short for another
    ("Freshman Composition II", "Freshman Composition II (HON)"),  # honors is its own title
    ("Analysis of Algorithms", "Design and Analysis of Algorithms"),  # it leaves out a real word
    ("Special Topics", "Special Topics: Cloud Computing"),  # a topic isn't the course's name
    ("Art History", "Architecture History and Theory"),
])
def test_different_titles_are_left_alone(first, second):
    assert not abbreviates(first, second)


def test_a_cut_off_title_can_stop_partway():
    cut = "Quantitative Analysis for Acc"  # 29 characters: 30, with the space it was cut after
    assert not abbreviates("Personal Nutrition", "Personal Nutrition and Cooking Basics")
    assert abbreviates(cut, "Quantitative Analysis for Accountants", cut_off=True)
    assert abbreviates("Personal Nutrition and Cooking", "Personal Nutrition and Cooking Basics", cut_off=True)


def test_every_title_of_a_course_gets_its_full_version():
    titles = {
        "Quantitative Analysis for Acc": Counter(grades=19, bluebook=12),
        "Quantitative Analysis for Accountants": Counter(syllabus=14),
        "Topics: Something Else": Counter(grades=2),
    }
    assert full_titles(titles) == {
        "Quantitative Analysis for Acc": "Quantitative Analysis for Accountants",
        "Quantitative Analysis for Accountants": "Quantitative Analysis for Accountants",
        "Topics: Something Else": "Topics: Something Else",
    }


def test_the_same_words_take_simple_syllabus_spelling():
    titles = {"Foundations Of Accounting": Counter(grades=30), "Foundations of Accounting": Counter(syllabus=4)}
    assert set(full_titles(titles).values()) == {"Foundations of Accounting"}


def test_a_list_of_cross_listed_titles_is_never_chosen():
    titles = {
        "Intro African American Studies": Counter(grades=33),
        "Introduction to African American Studies ; Approaches to American Culture": Counter(syllabus=5),
    }
    assert full_titles(titles)["Intro African American Studies"] == "Intro African American Studies"


def test_a_cross_listed_title_is_split_between_its_courses():
    both = "Introduction to African American Studies ; Approaches to American Culture"
    assert split_cross_listed_title(both, 2) == ["Introduction to African American Studies", "Approaches to American Culture"]
    assert split_cross_listed_title("Algebra ; Algebra", 3) == ["Algebra", "Algebra", "Algebra"]
    assert split_cross_listed_title(both, 3) == [both, both, both]  # it doesn't line up, so it's kept whole
    assert split_cross_listed_title("Calculus I", 1) == ["Calculus I"]

# ---------------------------------------------------------------- departments


def test_the_department_is_the_newest_semesters():
    sections = [("Fall 2022", "Electrical Engineering")] * 9 + [("Fall 2025", "Electrical & Computer Engineer")] * 2
    assert main_department(sections) == "Electrical & Computer Engineering"


def test_shared_units_only_count_when_there_is_nothing_else():
    assert main_department([("Fall 2025", "University College")] * 5 + [("Fall 2024", "Mathematics")]) == "Mathematics"
    assert main_department([("Fall 2025", "University College")]) == "University College"
    assert main_department([("Fall 2025", "COS (Admin Unit)"), ("Fall 2025", "Other")]) is None
    assert main_department([]) is None

# ---------------------------------------------------------------- who a section belongs to


def section(term, number, department, college="Sciences"):
    return {"term": term, "section": number, "college": college, "department": department, "totalStudents": 3, "grades": {"A": 3}}


def grades_for_two_smiths():
    return {
        "Smith, Jennifer": {"courses": {
            "BIO 1203": {"title": "Biosciences I", "sections": [section("Fall 2024", "001", "Integrative Biology")]},
            "HUM 2023": {"title": "Humanities", "sections": [section("Fall 2024", "001", "Philosophy & Classics", "Liberal and Fine Arts")]},
        }},
        "Jones, Sam": {"courses": {"BIO 1203": {"title": "Biosciences I", "sections": [section("Fall 2024", "002", "Integrative Biology")]}}},
    }


SPLIT = {"Jennifer Smith": {
    "Jennifer Smith (Integrative Biology)": ["Integrative Biology"],
    "Jennifer Smith (Philosophy & Classics)": ["Philosophy & Classics"],
}}


def test_without_a_split_the_name_is_one_professor():
    combiner = Combiner()
    combiner.add_grades(grades_for_two_smiths())
    assert list(combiner.professors) == ["Jennifer Smith", "Sam Jones"]
    assert set(combiner.professors["Jennifer Smith"]["courses"]) == {"BIO 1203", "HUM 2023"}


def test_a_split_name_becomes_two_professors():
    combiner = Combiner(SPLIT)
    combiner.add_grades(grades_for_two_smiths())
    assert "Jennifer Smith" not in combiner.professors
    assert set(combiner.professors["Jennifer Smith (Integrative Biology)"]["courses"]) == {"BIO 1203"}
    assert set(combiner.professors["Jennifer Smith (Philosophy & Classics)"]["courses"]) == {"HUM 2023"}
    output = combiner.sorted_output()
    assert output["Jennifer Smith (Integrative Biology)"]["department"] == "Integrative Biology"
    assert output["Jennifer Smith (Philosophy & Classics)"]["department"] == "Philosophy & Classics"


def test_an_ungraded_section_goes_to_whoever_teaches_that_course():
    combiner = Combiner(SPLIT)
    combiner.add_grades(grades_for_two_smiths())
    # Bluebook has a new semester of each course, under the one name both of them share.
    combiner.add_bluebook({"Smith, Jennifer A": {"courses": {
        "HUM 2023": {"title": "Humanities", "sections": [{"term": "Fall 2026", "section": "001", "instructorEvaluation": 4.5, "courseEvaluation": 4.4}]},
        "BIO 1404": {"title": "Biosciences II", "sections": [{"term": "Fall 2026", "section": "001", "instructorEvaluation": 4.0, "courseEvaluation": 4.0}]},
    }}})
    assert "Fall 2026" in combiner.professors["Jennifer Smith (Philosophy & Classics)"]["courses"]["HUM 2023"]["semesters"]
    # She doesn't teach BIO 1404, but she's the one who teaches BIO.
    assert "BIO 1404" in combiner.professors["Jennifer Smith (Integrative Biology)"]["courses"]


def test_a_professor_with_two_names_is_one_professor(monkeypatch):
    monkeypatch.setattr("combine.build_professors.OTHER_NAMES", {"Krishnamurthy Raman": ["K. K. Raman", "K.K. Raman"]})
    combiner = Combiner()
    combiner.add_grades({"Raman, Krishnamurthy": {"courses": {
        "ACC 5943": {"title": "Financial Statement Analysis", "sections": [section("Fall 2025", "001", "Accounting")]},
    }}})
    combiner.add_syllabi({"an-id": {"name": "K. K. Raman", "courses": {
        "ACC 5943": {"title": "Financial Statement Analysis", "sections": [{"term": "Fall 2026", "section": "001", "syllabusCode": "abc123xyz"}]},
    }}}, {"Fall 2025"}, {})
    combiner.add_rmp({"VGVhY2hlci0zMDQ2NDYx": {
        "name": "K.K. Raman", "department": "Accounting", "avgRating": 3, "avgDifficulty": 3,
        "wouldTakeAgainPercent": 50, "recentReviews": [],
    }})
    assert list(combiner.professors) == ["Krishnamurthy Raman"]
    raman = combiner.professors["Krishnamurthy Raman"]
    assert list(raman["courses"]["ACC 5943"]["semesters"]) == ["Fall 2025", "Fall 2026"]
    assert [profile["rmpId"] for profile in raman["rmp"]] == [3046461]


# Real professors, their other names, a course they teach, and Rate My Professors profiles as
# (name, number, reviewed course). The last list has the numbers of the profiles they should get.
@pytest.mark.parametrize("name, other_names, course, profiles, expected", [
    ("Ellis II, Ronald", {"Ronald Ellis II": ["Ron Ellis"]}, "MUS 3801", [("Ron Ellis", 1597981, "MUS3801")], [1597981]),
    # "M. Neal Guentzel" has the same match key as "M Guentzel", and the first profile is still added once.
    ("Guentzel, M", {"M Guentzel": ["M. Neal Guentzel", "Neal Guentzel"]}, "MMI 3713",
     [("M. Guentzel", 405383, "MICRO3713"), ("Neal Guentzel", 2448638, "3713")], [405383, 2448638]),
    # Only the second one has a review for a course they teach.
    ("Camargo, Maria", {"Maria Camargo": ["Elena Camargo"]}, "AIS 1203",
     [("Maria Camargo", 2373428, "KIN3321"), ("Elena Camargo", 2223765, "AIS1203")], [2223765]),
])
def test_a_professor_gets_the_profiles_under_their_other_names(monkeypatch, name, other_names, course, profiles, expected):
    monkeypatch.setattr("combine.build_professors.OTHER_NAMES", other_names)
    combiner = Combiner()
    combiner.add_grades({name: {"courses": {course: {"title": "t", "sections": [section("Fall 2025", "001", "Biology")]}}}})
    combiner.add_rmp({
        base64.b64encode(f"Teacher-{number}".encode()).decode(): {
            "name": profile_name, "department": "Biology", "avgRating": 3, "avgDifficulty": 3,
            "wouldTakeAgainPercent": 50, "recentReviews": [{"course": reviewed}],
        }
        for profile_name, number, reviewed in profiles
    })
    (professor,) = combiner.professors.values()
    assert [profile["rmpId"] for profile in professor["rmp"]] == expected


def with_syllabi(taught, listed, emails):
    """A Combiner with these graded Fall 2025 sections, {name: [codes]}, and then these syllabi,
    {name: [(code, term, section)]}. A section's syllabus code is "BIO 1221 001"."""
    combiner = Combiner()
    combiner.add_grades({
        name: {"courses": {code: {"title": "t", "sections": [section("Fall 2025", f"{number}", "Biology")]} for code in codes}}
        for number, (name, codes) in enumerate(taught.items())
    })
    syllabi = {}
    for name, rows in listed.items():
        courses = {}
        for code, term, number in rows:
            posted = {"term": term, "section": number, "syllabusCode": f"{code} {number}"}
            courses.setdefault(code, {"title": "t", "sections": []})["sections"].append(posted)
        syllabi[f"id of {name}"] = {"name": name, "courses": courses}
    combiner.add_syllabi(syllabi, {"Fall 2025"}, emails)
    return combiner


def teachers(combiner, term="Fall 2026"):
    return {f"{key.course} {key.section}": name for key, name in combiner.owners.items() if key.term == term}


# Real people and courses. John McMurray is the coordinator, and never taught anything.
BIO_1221 = {
    "John McMurray": [("BIO 1221", "Fall 2026", "001"), ("BIO 1221", "Fall 2026", "002")],
    "Taylor Clanton": [("BIO 1221", "Fall 2026", "001")],
}


def test_a_syllabus_with_several_people_goes_to_who_taught_the_course_before():
    combiner = with_syllabi({"Clanton, Taylor": ["BIO 1221"]}, BIO_1221, {})
    assert teachers(combiner) == {"BIO 1221 001": "Taylor Clanton", "BIO 1221 002": "John McMurray"}


def test_having_taught_this_course_counts_before_having_taught_another():
    taught = {"McMurray, John": ["BIO 1201"], "Clanton, Taylor": ["BIO 1221"]}
    assert teachers(with_syllabi(taught, BIO_1221, {}))["BIO 1221 001"] == "Taylor Clanton"


def test_having_taught_anything_counts_when_nobody_taught_the_course():
    combiner = with_syllabi({"McMurray, John": ["BIO 1201"]}, BIO_1221, {})
    assert teachers(combiner)["BIO 1221 001"] == "John McMurray"


def test_without_anything_to_go_on_it_is_who_is_on_the_fewest_sections():
    assert teachers(with_syllabi({}, BIO_1221, {}))["BIO 1221 001"] == "Taylor Clanton"


# CS 3443 in Summer 2026: Hend Alkittawi taught it before, but only Juan Valadez is on the page.
CS_3443 = {"Hend Alkittawi": [("CS 3443", "Fall 2026", "01T")], "Juan Valadez": [("CS 3443", "Fall 2026", "01T")]}


@pytest.mark.parametrize("emails, teacher", [
    (["juan.valadez@utsa.edu"], "Juan Valadez"),
    (["juan.valadez@utsa.edu", "juan.valadez@utsa.edu"], "Juan Valadez"),  # some pages have it twice
    (["juan.v@utsa.edu"], "Juan Valadez"),  # part of the name is enough
    (["juan.valadez@utsa.edu", "somebody.else@utsa.edu"], "Juan Valadez"),
    # The page has both or neither, so it's who taught the course before.
    (["juan.valadez@utsa.edu", "hend.alkittawi@utsa.edu"], "Hend Alkittawi"),
    (["somebody.else@utsa.edu"], "Hend Alkittawi"),
    ([], "Hend Alkittawi"),
])
def test_somebody_who_is_not_on_the_syllabus_page_does_not_teach_it(emails, teacher):
    combiner = with_syllabi({"Alkittawi, Hend": ["CS 3443"]}, CS_3443, {"CS 3443 01T": emails})
    assert teachers(combiner) == {"CS 3443 01T": teacher}
    assert combiner.to_read == []


def test_only_syllabi_with_several_people_are_listed_to_read():
    assert with_syllabi({}, BIO_1221, {}).to_read == ["BIO 1221 001"]


def test_an_assistant_is_not_taken_for_their_coordinator():
    # Sevan Alwan is on Andrew Rodriguez's BIO 1201 syllabus, and teaches BIO 1203 alone.
    combiner = with_syllabi({"Rodriguez, Andrew": ["BIO 1201"]}, {
        "Andrew Rodriguez": [("BIO 1201", "Fall 2025", "0")],
        "Sevan Alwan": [("BIO 1201", "Fall 2025", "0"), ("BIO 1203", "Fall 2026", "013")],
    }, {})
    assert teachers(combiner) == {"BIO 1203 013": "Sevan Alwan"}


def test_a_nickname_is_the_professor_whose_sections_they_have():
    combiner = with_syllabi({"Karam, Daniel": ["KIN 3313"]}, {
        "Dan Karam": [("KIN 3313", "Fall 2025", "0"), ("KIN 3313", "Fall 2026", "001")],
    }, {})
    assert teachers(combiner) == {"KIN 3313 001": "Daniel Karam"}


def test_a_split_has_to_place_every_department():
    grades = grades_for_two_smiths()
    grades["Smith, Jennifer"]["courses"]["AIS 1203"] = {"title": "AIS", "sections": [section("Fall 2024", "009", "University College")]}
    with pytest.raises(ValueError, match="University College"):
        Combiner(SPLIT).add_grades(grades)


def test_a_split_for_nobody_is_an_error():
    with pytest.raises(ValueError, match="Jane Nobody"):
        Combiner({"Jane Nobody": {"A": ["Art"], "B": ["Music"]}}).add_grades(grades_for_two_smiths())

# ---------------------------------------------------------------- the same-name report


def test_two_unrelated_colleges_are_reported_and_a_joint_appointment_is_not():
    def taught(subject, department, college, count=3):
        return {f"{subject} 1003": {"title": "t", "sections": [section("Fall 2024", f"00{n}", department, college) for n in range(count)]}}

    grades = {
        # Biology and humanities: nothing in common.
        "Smith, Jennifer": {"courses": {**taught("BIO", "Integrative Biology", "Sciences"), **taught("HUM", "Philosophy & Classics", "Liberal and Fine Arts")}},
        # Computer science, before and after it moved to a new college: the same department.
        "Heaps, John": {"courses": {**taught("CS", "Computer Science", "Sciences"), **taught("CS", "Computer Science", "AI, Cyber and Computing")}},
        # One guest section in another college isn't a second person.
        "Jones, Sam": {"courses": {**taught("BIO", "Integrative Biology", "Sciences"), **taught("MUS", "Music", "Liberal and Fine Arts", count=1)}},
        # First-year courses are taught by everyone.
        "Lee, Ana": {"courses": {**taught("MAT", "Mathematics", "Sciences"), **taught("AIS", "University College", "University College")}},
    }
    found = find_same_names(grades, bluebook={}, syllabi={})
    assert [entry["name"] for entry in found] == ["Jennifer Smith"]
    assert sorted(found[0]["unrelated"]) == ["Liberal and Fine Arts", "Sciences"]


def test_bluebook_and_simple_syllabus_are_signs_too():
    grades = {"Karimi, Amir": {"courses": {"ME 3293": {"title": "t", "sections": [section("Fall 2024", "001", "Mechanical Engineering")]}}}}
    bluebook = {"Karimi, Amir H": {"courses": {}}, "Karimi, Amir R": {"courses": {}}}
    syllabi = {
        "id-one": {"name": "Amir Karimi", "courses": {"ME 3293": {}}},
        "id-two": {"name": "Amir Karimi", "courses": {"MBA 5413": {}}},
    }
    assert find_same_names(grades, {}, {}) == []
    assert find_same_names(grades, bluebook, {})[0]["clues"] == 1
    assert find_same_names(grades, bluebook, syllabi)[0]["clues"] == 2


def test_the_report_leaves_out_a_name_a_person_has_settled(tmp_path, monkeypatch):
    grades = {
        name: {"courses": {
            "BIO 1203": {"title": "t", "sections": [section("Fall 2024", f"00{n}", "Integrative Biology") for n in range(3)]},
            "HUM 2023": {"title": "t", "sections": [section("Fall 2024", f"00{n}", "Philosophy & Classics", "Liberal and Fine Arts") for n in range(3)]},
        }}
        for name in ("Smith, Jennifer", "Prevost, John", "Lee, Ana")
    }
    monkeypatch.setattr(same_names, "CHECKED_NAMES", {"John Prevost"})
    report = tmp_path / "report.md"
    found = write_report(report, grades, {}, {}, SPLIT)
    assert [entry["name"] for entry in found] == ["Ana Lee"]
    text = report.read_text()
    assert "## Ana Lee" in text and "Prevost" not in text and "Smith" not in text

# ---------------------------------------------------------------- old course codes

# Descriptions from catalog_data.json, word for word.
CS_2123 = (
    "Prerequisite: CS 2113. Abstract data structures (stacks, queues, lists, trees), recursion, sorting, and searching. "
    "Implementation of data structures using explicit memory management and introduction to abstract data type design "
    "and encapsulation. The course includes 3 hours of lecture per week. (Formerly CS 1723 and CS 2124. Credit can only "
    "be earned for one of the following courses: CS 2124, CS 1723, or CS 2123.) Generally offered: Fall, Spring, Summer. "
    "Generally Scheduled Location: Main Campus, Internet. Course Fees: DL01 $75; IUCA $45; LTAI $40.83."
)
ISC_2053 = (
    "This course introduces several fundamental programming constructs and practices, including logic, algorithms, "
    "pseudocode, syntax, and code readability. Control structures, arithmetic and logical operators, functions, "
    "arrays/lists, regular expressions, classes/objects, integrated development environments, and exception handling "
    "are covered in this course. The emphasis will be on building problem-solving and coding skills that apply to any "
    'language. (Formerly titled "Programming Languages I with Scripting." Formerly IS 2053. Credit cannot be earned '
    "for both IS 2053 and ISC 2053.) Generally Scheduled Location: Main Campus, Online/Internet. Course Fees: DL01 $75; "
    "LTAI $40.83."
)
RFD_4763 = (
    "Prerequisite: MKT 3013. Focuses on the processes involved in professionally marketing and selling real estate. "
    "Emphasis is on integrating the four elements of a marketing mix—promotion, place, product, and price—and showing "
    "how they are used within the real estate industry to create marketing strategies. Formerly MKT 4763, credit "
    "cannot be earned for both MKT 4763 and RFD 4763. This course has Differential Tuition."
)
CS_3733 = (
    "Prerequisite: CS 3423, CS 3443, and CS 3843 (formerly CS 3844). An introduction to the functions and major "
    "techniques of a modern multiprogramming operating system. Includes exposure to the fundamentals of processor "
    "management, process synchronization, memory management, and peripheral management. Generally offered: Fall, "
    "Spring. Generally Scheduled Location: Main Campus, Internet. This course has Differential Tuition. Course Fee: "
    "IUCA $45; DL01 $75."
)
EE_5113 = (
    "Prerequisite: Graduate standing or consent of instructor. VLSI Circuit Design, CMOS technology and device "
    "modeling, structured digital circuits, VLSI systems; computer-aided design tools, placement, routing, extraction, "
    "design rule checking, graphic editors, simulation, verification, minimization, silicon compilation, test pattern "
    "generation, theory for design automation, and chip design. (Formerly EE 5323 Topic 1: VLSI I. Credit cannot be "
    "earned for both EE 5113 and EE 5323 VLSI I.) This course has Differential Tuition."
)
ES_5973 = (
    "Prerequisite: Graduate standing and permission in writing (form available) from the instructor and the student’s "
    "Graduate Advisor of Record. The directed research course may involve a laboratory, field-based, or theoretical "
    "problem. May be repeated for credit, but not more than 3 hours, regardless of discipline, will apply to the "
    "Master’s degree. (Formerly EES 5971-3.) This course has Differential Tuition. Course Fee: GS01 $90."
)
ENG_5763 = "Critical study of poetry, prose, and drama of Latina/o writers. Course Fee: GL01 $90."


def test_a_formerly_note_gives_the_old_codes():
    assert former_codes("CS 2123", CS_2123) == ["CS 1723", "CS 2124"]  # not the codes in the next sentence


def test_an_old_title_is_not_an_old_code():
    assert former_codes("ISC 2053", ISC_2053) == ["IS 2053"]


def test_a_course_is_never_its_own_old_code():
    assert former_codes("RFD 4763", RFD_4763) == ["MKT 4763"]  # its note ends in a comma, not a full stop


def test_the_old_code_of_a_prerequisite_belongs_to_the_prerequisite():
    assert former_codes("CS 3733", CS_3733) == []  # CS 3844 was CS 3843's code


def test_a_topic_of_a_topics_course_is_not_an_old_code():
    assert former_codes("EE 5113", EE_5113) == []


def test_a_range_of_codes_is_not_read():
    assert former_codes("ES 5973", ES_5973) == []


def test_a_description_with_no_note_has_no_old_codes():
    assert former_codes("ENG 5763", ENG_5763) == []

# ---------------------------------------------------------------- filing sections under today's code


def catalog(*courses):
    return {"A college": {"subjects": {"ANY": {"courses": {
        code: {"title": title, "description": note} for code, title, note in courses
    }}}}}


# Real courses, with only the note from each description.
CATALOG = catalog(
    ("NDRB 1033", "Drugs and Society", "Formerly BIO 1033. Credit cannot be earned for both NDRB 1033 and BIO 1033."),
    ("CPE 2583", "Microcomputer Systems I", "(Formerly EE 3463. Same as EE 2583.)"),
    ("EE 2583", "Microcomputer Systems I", "(Formerly EE 3463. Same as CPE 2583.)"),
    ("POL 2703", "Scope and Methods", ""),
    ("POL 3803", "Scope and Methods", "(Formerly POL 2703. Credit cannot be earned for both POL 3803 and POL 2703.)"),
    ("FMS 2043", "Basics of Screenwriting", "(Same as HUM 2043.)"),
    ("FMS 4023", "Topics in Screenwriting", ""),
    ("ISE 3653", "Operations Research I", "(Same as ME 3273. Credit cannot be earned for both ME 3273 and ISE 3653.)"),
    ("CME 2303", "Transport Phenomena I", "(Credit cannot be earned for both CME 2303 and CME 3303.)"),
    ("CS 6273", "Parallel Algorithms", ""),
    ("MSC 3014", "Training Management and the Warfighting Functions", ""),
    ("GEO 4963", "Internship", ""),
    ("GEO 4883", "Petroleum Geology", ""),
    ("BIO 3213", "Animal Behavior", "(Formerly NDRB 3213.)"),
    ("BIO 4913", "Independent Study", ""),
    ("IS 5143", "Information Technology", ""),
)


def combined(*taught):
    """A Combiner with one professor's graded sections, given as (code, title, students)."""
    combiner = Combiner(catalog=CATALOG)
    combiner.add_grades({"Smith, Jennifer": {"courses": {
        code: {"title": title, "sections": [{**section("Fall 2022", "001", "Biology"), "grades": {"A": students}}]}
        for code, title, students in taught
    }}})
    return combiner


def filed(combiner):
    """Where the professor's sections are, as {code: [(old code, students)]}."""
    return {
        code: [(each.get("oldCode"), each["grades"]["A"]) for each in course["semesters"]["Fall 2022"]]
        for code, course in combiner.professors["Jennifer Smith"]["courses"].items()
    }


def test_an_old_and_a_new_section_with_the_same_number_are_both_kept():
    combiner = combined(("BIO 1033", "Drugs and Society", 116), ("NDRB 1033", "Drugs and Society", 4))
    assert filed(combiner) == {"NDRB 1033": [("BIO 1033", 116), (None, 4)]}


def test_a_course_that_became_two_is_under_both():
    combiner = combined(("EE 3463", "Microcomputer Systems I", 30))
    assert filed(combiner) == {"CPE 2583": [("EE 3463", 30)], "EE 2583": [("EE 3463", 30)]}
    assert len(combiner.sections) == 1


def test_a_renamed_subject_moves_every_course():
    # Even one the catalog still has under the old name.
    assert filed(combined(("IS 5143", "Information Technology", 20))) == {"ISC 5143": [("IS 5143", 20)]}


def test_a_course_gone_before_its_subject_was_renamed_stays_put():
    assert filed(combined(("IS 3453", "Networking Fundamentals", 20))) == {"IS 3453": [(None, 20)]}


def test_a_review_can_name_the_old_number():
    combiner = combined(("POL 2703", "Scope and Methods", 5))
    assert taught_numbers(combiner.professors["Jennifer Smith"]) == {"2703", "3803"}


def test_bluebook_finds_the_professor_of_a_course_with_a_new_code():
    combiner = Combiner({"Jennifer Smith": {"Biologist": ["Biology"], "Programmer": ["Computing"]}}, CATALOG)
    combiner.add_grades({"Smith, Jennifer": {"courses": {
        "BIO 1203": {"title": "Biosciences I", "sections": [section("Fall 2022", "001", "Biology")]},
        "IS 5143": {"title": "Information Technology", "sections": [section("Fall 2022", "001", "Computing")]},
    }}})
    combiner.add_bluebook({"Smith, Jennifer A": {"courses": {"IS 5143": {"title": "Information Technology", "sections": [
        {"term": "Fall 2026", "section": "001", "instructorEvaluation": 4.5, "courseEvaluation": 4.4},
    ]}}}})
    assert set(combiner.professors["Programmer"]["courses"]["ISC 5143"]["semesters"]) == {"Fall 2022", "Fall 2026"}


@pytest.mark.parametrize("code, title, could_be", [
    ("EE 3463", "Microcomputer Systems I", "CPE 2583 Microcomputer Systems I or EE 2583 Microcomputer Systems I"),
    ("POL 2703", "Scope and Methods", "POL 3803 Scope and Methods"),  # the catalog still has it too
    # No "Formerly" note names these.
    ("ME 3273", "Operations Research", "ISE 3653 Operations Research I"),  # "Same as"
    ("CME 3303", "Transport", "CME 2303 Transport Phenomena I"),  # "Credit cannot be earned for both"
    ("HUM 4023", "Topics:Writing forTV/Streaming", "FMS 4023 Topics in Screenwriting"),  # other HUM courses moved to FMS
    ("CS 6253", "Parallel Algorithms", "CS 6273 Parallel Algorithms"),  # the same title and subject
    ("MSC 3013", "Train Mgmt Warfighting Funct", "MSC 3014 Training Management and the Warfighting Functions"),
])
def test_an_unsettled_code_is_listed_and_stays_put(monkeypatch, code, title, could_be):
    assert combined((code, title, 5)).unsettled_codes() == []  # it's in MOVED

    monkeypatch.delitem(MOVED, code)
    combiner = combined((code, title, 5))
    assert filed(combiner) == {code: [(None, 5)]}
    assert combiner.unsettled_codes() == [f"{code} {title} (1 sections): {could_be}?"]


@pytest.mark.parametrize("code, title", [
    ("ART 4963", "Internship"),  # GEO 4963 has the title, but it's another subject
    ("GEO 5303", "Petroleum Geology"),  # GEO 4883 has the title, but it's the undergraduate course
    ("NDRB 4913", "Independent Study"),  # BIO 4913 has the number, but only one NDRB course moved to BIO
])
def test_a_course_that_is_only_a_bit_alike_is_not_listed(code, title):
    assert combined((code, title, 5)).unsettled_codes() == []


def test_no_code_is_in_both_lists():
    assert not KEPT & set(MOVED)

# ---------------------------------------------------------------- the catalog's courses and colleges


def listed(title, note=""):
    """A course as catalog_data.json has it."""
    return {
        "title": title, "credit_hours": 3, "lecture_hours": 3, "lab_hours": 0, "transfer_number": None,
        "description": note,
    }


BUSINESS = "Carlos Alvarez College of Business"
COMPUTING = "College of AI, Cyber and Computing"
ENGINEERING = "Klesse College of Engineering and Integrated Design"
DA = {"name": "Data Analytics", "courses": {"DA 6213": listed("Data-Driven Decision Making and Design")}}

# Real courses in their real places. The descriptions are cut down to the note, except CS 2123's.
COLLEGES = {
    BUSINESS: {
        "subjects": {"DA": DA},
        "departments": {
            "Department of Management": {"subjects": {"MGT": {"name": "Management", "courses": {
                "MGT 4143": listed("Introduction to Project Management", "(Formerly MOT 4143 and MS 4333.)"),
            }}}},
            "Department of Operations and Analytics": {"subjects": {"SCM": {"name": "Supply Chain Management", "courses": {
                "SCM 4333": listed("Project Management", "(Formerly MS 4333.)"),
            }}}},
        },
    },
    COMPUTING: {
        "subjects": {},
        "departments": {
            "Department of Computer Science": {"subjects": {"CS": {"name": "Computer Science", "courses": {
                "CS 2123": {**listed("Data Structures", CS_2123), "transfer_number": "COSC 2336"},
            }}}},
            "Department of Information Systems and Cybersecurity": {"subjects": {"IS": {
                "name": "Information Systems", "courses": {"IS 5143": listed("Information Technology")},
            }}},
            "Department of Statistics and Data Science": {"subjects": {"DA": DA}},
        },
    },
    ENGINEERING: {
        "subjects": {"EGR": {"name": "Engineering", "courses": {"EGR 1403": listed("Technical Communication")}}},
        "departments": {},
    },
    "College of Liberal and Fine Arts": {
        "subjects": {},
        "departments": {
            "Interdisciplinary School for Engagement in Humanities and Social Sciences": {"subjects": {"FMS": {
                "name": "Film and Media Studies", "courses": {"FMS 2043": listed("Basics of Screenwriting")},
            }}},
        },
    },
}


def course_list(*taught):
    """The course list, when one professor has a graded section of each of these (code, title)."""
    combiner = Combiner(catalog=COLLEGES)
    combiner.add_grades({"Smith, Jennifer": {"courses": {
        code: {"title": title, "sections": [section("Fall 2022", "001", "Biology")]} for code, title in taught
    }}})
    return get_courses(COLLEGES, combiner.codes, get_moved_codes(combiner))


def test_a_course_has_what_the_catalog_says():
    assert course_list()["CS 2123"] == {
        "title": "Data Structures",
        "subject": "Computer Science",
        "creditHours": 3,
        "lectureHours": 3,
        "labHours": 0,
        "transferNumber": "COSC 2336",
        "description": CS_2123,
        "formerTitles": [],
        "formerCodes": ["CS 1723", "CS 2124"],
        "homes": [{"college": COMPUTING, "department": "Department of Computer Science"}],
    }


def test_a_course_only_a_college_lists_has_no_department():
    assert course_list()["EGR 1403"]["homes"] == [{"college": ENGINEERING, "department": None}]


def test_a_course_in_two_places_has_both():
    assert course_list()["DA 6213"]["homes"] == [
        {"college": BUSINESS, "department": None},
        {"college": COMPUTING, "department": "Department of Statistics and Data Science"},
    ]


@pytest.mark.parametrize("note, titles", [
    # PSY 2503, with curly quotes.
    ("(Formerly titled “Developmental Psychology.”) This course has Differential Tuition.", ["Developmental Psychology"]),
    # MGT 4943 has two.
    ('(Previously titled "Managing Effective Teams and Resolving Conflict" and "Managing Teams and Avoiding Conflict".)',
     ["Managing Effective Teams and Resolving Conflict", "Managing Teams and Avoiding Conflict"]),
    # ISC 4143: the catalog's typo, and an old code after the title.
    ('(Formally titled "Wide Area Networks." Formerly IS 4143.)', ["Wide Area Networks"]),
    # EE 3533 has a colon.
    ('(Formerly titled: "Probability and Stochastic Processes." Same as CPE 3533.)', ["Probability and Stochastic Processes"]),
    # ISC 3543 has a capital T.
    ('(Formerly Titled: "Cyber Analytics Policy, Law and Ethics." Formerly IS 3543.)', ["Cyber Analytics Policy, Law and Ethics"]),
    # CME 4264 has no quotes.
    ("(Formerly titled Product and Process Design. Same as CME 4263.)", ["Product and Process Design"]),
    # NDRB 1033 only has an old code.
    ("Formerly BIO 1033.", []),
])
def test_a_formerly_titled_note_gives_the_old_titles(note, titles):
    assert former_titles(note) == titles


def test_the_course_list_has_a_courses_old_titles():
    note = "(Formerly titled “Developmental Psychology.”)"
    colleges = {"A college": {"subjects": {"PSY": {"name": "Psychology", "courses": {
        "PSY 2503": listed("Lifespan Developmental Psychology", note),
    }}}, "departments": {}}}
    courses = get_courses(colleges, Combiner(catalog=colleges).codes, {})
    assert courses["PSY 2503"]["formerTitles"] == ["Developmental Psychology"]


def test_an_old_code_no_note_names_is_added():
    assert course_list(("HUM 2043", "Basics of Screenwriting"))["FMS 2043"]["formerCodes"] == ["HUM 2043"]


def test_an_old_code_filed_under_another_course_is_left_out():
    courses = course_list(("MS 4333", "Project Management"))
    assert courses["SCM 4333"]["formerCodes"] == ["MS 4333"]
    assert courses["MGT 4143"]["formerCodes"] == ["MOT 4143"]


def test_a_course_is_listed_under_its_subjects_new_name():
    courses = course_list()
    assert "IS 5143" not in courses
    assert courses["ISC 5143"]["formerCodes"] == ["IS 5143"]


def test_a_college_has_the_names_of_its_departments():
    assert get_colleges(COLLEGES)[BUSINESS] == {
        "departments": ["Department of Management", "Department of Operations and Analytics"],
    }
    assert get_colleges(COLLEGES)[ENGINEERING] == {"departments": []}

# ---------------------------------------------------------------- courses the catalog doesn't list


def taught(*sections):
    """A professor as sorted_output has them, from (code, term, title) for each section."""
    courses = {}
    for code, term, title in sections:
        semesters = courses.setdefault(code, {"semesters": {}})["semesters"]
        semesters.setdefault(term, []).append({"title": title})
    return {"department": None, "courses": courses, "rmp": []}


# Real courses, terms and titles. Only CS 2123 is in the catalog. The newest three terms are 2026's.
PROFESSORS = {
    "Listed": taught(("CS 2123", "Summer 2026", "Data Structures"), ("CS 2123", "Fall 2026", "Data Structures")),
    "Recent": taught(
        ("MS 4313", "Spring 2025", "Six Sigma and Lean Operations"),
        ("MS 4313", "Spring 2026", "Six Sigma and Lean Operations"),
    ),
    "Both": taught(
        ("CS 2123", "Fall 2026", "Data Structures"),
        ("CS 5583", "Spring 2025", "Kernel Concepts and Programming"),
        ("MS 4313", "Fall 2022", "Six Sigma and Lean Operations"),
    ),
    "Nothing left": taught(("PLGL 0200", "Summer 2023", "Paralegal Certificate II")),
}


def test_a_course_taught_recently_is_kept_with_only_a_title():
    kept, _ = unlisted_courses(PROFESSORS, course_list())
    assert kept == {"MS 4313": {
        "title": "Six Sigma and Lean Operations",
        "subject": None,
        "creditHours": None,
        "lectureHours": None,
        "labHours": None,
        "transferNumber": None,
        "description": None,
        "formerTitles": [],
        "formerCodes": [],
        "homes": [],
    }}


def test_a_course_not_taught_recently_is_removed():
    _, removed = unlisted_courses(PROFESSORS, course_list())
    assert removed == {"CS 5583", "PLGL 0200"}
    # The old MS 4313 section stays, because somebody else taught that course recently.
    assert set(without_courses(PROFESSORS, removed)["Both"]["courses"]) == {"CS 2123", "MS 4313"}
    # professors.json still has the course.
    assert "CS 5583" in PROFESSORS["Both"]["courses"]


def test_a_professor_with_no_course_left_is_removed():
    _, removed = unlisted_courses(PROFESSORS, course_list())
    assert set(without_courses(PROFESSORS, removed)) == {"Listed", "Recent", "Both"}


@pytest.mark.parametrize("sections, title", [
    # Every section has its own title: the part they share.
    ([("Fall 2026", "Music Studio Class: Voice"), ("Fall 2026", "Music Studio Class: Piano")], "Music Studio Class"),
    # One title in the newest term is used whole, whatever the older terms had.
    ([("Spring 2024", "Ind Study-Management Science"), ("Summer 2026", "Ind Study-OSCM")], "Ind Study-OSCM"),
    ([("Fall 2026", "Music Studio Class: Voice")], "Music Studio Class: Voice"),
    # Titles that still differ: the most common one.
    ([("Spring 2024", "Ind Study-Management Science"), *[("Spring 2024", "Ind Study-OSCM")] * 2], "Ind Study-OSCM"),
])
def test_a_kept_courses_title_comes_from_its_newest_term(sections, title):
    kept, _ = unlisted_courses({"A": taught(*(("MUS 5500", *each) for each in sections))}, {})
    assert kept["MUS 5500"]["title"] == title


def test_a_course_missing_from_the_course_list_stops_the_run():
    with pytest.raises(ValueError, match="CS 5583"):
        check_courses_listed(PROFESSORS, course_list())
    kept, removed = unlisted_courses(PROFESSORS, course_list())
    check_courses_listed(without_courses(PROFESSORS, removed), course_list() | kept)

# ---------------------------------------------------------------- the catalog's titles


@pytest.mark.parametrize("title, catalog_title, expected", [
    # GES 3683 is abbreviated, and GBA 4023 is cut off at 30 characters.
    ("Sustainable Land Use Mgmt", "Sustainable Land Use Management", "Sustainable Land Use Management"),
    ("Conducting Innovative Research", "Conducting Innovative Research and Discovery", "Conducting Innovative Research and Discovery"),
    # PAD 5363: the same words, written another way.
    ("Public Budgeting & Finance", "Public Budgeting and Finance", "Public Budgeting and Finance"),
    # BAN 5003, BIO 3173, BAN 4203 and ISC 4893: a space in the wrong place, or a missing one.
    ("Introduction to Business Analytics and Artificial Intelligen ce", "Introduction to Business Analytics and Artificial Intelligence",
     "Introduction to Business Analytics and Artificial Intelligence"),
    ("Critical Analysis and Reasoning Skills Related to Human Heal th", "Critical Analysis and Reasoning Skills Related to Human Health",
     "Critical Analysis and Reasoning Skills Related to Human Health"),
    ("BusinessAnalytics Applications", "Business Analytics Applications", "Business Analytics Applications"),
    ("Cyber Security Capstone", "Cybersecurity Capstone", "Cybersecurity Capstone"),
    # CRJ 6303 is a topic, and BAN 3053 is an old title.
    ("Policing and the Law", "Seminar on Topics in Policing", "Policing and the Law"),
    ("Management Science and Operations Technology", "Business Modeling and Optimization", "Management Science and Operations Technology"),
])
def test_only_a_short_form_becomes_the_catalogs_title(title, catalog_title, expected):
    professors = {"A": taught(("ANY 1003", "Fall 2025", title))}
    output, changed = with_catalog_titles(professors, {"ANY 1003": {"title": catalog_title}})
    assert output["A"]["courses"]["ANY 1003"]["semesters"]["Fall 2025"][0]["title"] == expected
    assert changed == (title != expected)


def test_a_professors_course_has_no_course_name():
    professors = {"A": taught(("GES 3683", "Summer 2026", "Sustainable Land Use Mgmt"))}
    professors["A"]["courses"]["GES 3683"]["courseName"] = "Sustainable Land Use Mgmt"
    output, _ = with_catalog_titles(professors, {"GES 3683": {"title": "Sustainable Land Use Management"}})
    assert set(output["A"]["courses"]["GES 3683"]) == {"semesters"}
    # professors.json still has the courseName and the section's own title.
    course = professors["A"]["courses"]["GES 3683"]
    assert course["courseName"] == "Sustainable Land Use Mgmt"
    assert course["semesters"]["Summer 2026"][0]["title"] == "Sustainable Land Use Mgmt"

# ---------------------------------------------------------------- a professor's department, college and titles


# Real names from the catalog.
PLACES = catalog_places({
    college: {"departments": {department: {} for department in departments}}
    for college, departments in {
        "Carlos Alvarez College of Business": ["Department of Accounting", "Department of Finance"],
        "College of AI, Cyber and Computing": ["Department of Computer Engineering", "Department of Computer Science"],
        "College of Education and Human Development": [
            "Department of Bicultural-Bilingual Studies", "Department of Race, Ethnicity, Gender, and Sexuality Studies",
        ],
        "College of Liberal and Fine Arts": ["School of Art", "School of Communication, Language and Culture"],
        "College of Sciences": ["Department of Biology, Health, and the Environment"],
        "Klesse College of Engineering and Integrated Design": [
            "Department of Electrical Engineering", "School of Architecture and Planning", "Electrical and Computer Engineering",
        ],
        "Honors College": [],
    }.items()
})


def homes(*names):
    return [home for name in names for home in homes_named(name, PLACES)]


@pytest.mark.parametrize("name, places", [
    # Written another way: the grades, then the directory.
    ("Biology, Health, & Environment", ["Department of Biology, Health, and the Environment"]),
    ("School of Architecture + Planning", ["School of Architecture and Planning"]),
    # In CATALOG_NAMES: both became one school, and an old name.
    ("Communication", ["School of Communication, Language and Culture"]),
    ("Modern Languages", ["School of Communication, Language and Culture"]),
    ("Integrative Biology", ["Department of Biology, Health, and the Environment"]),
    # The directory's one page for two departments.
    ("Bicultural-Bilingual Studies/Race, Ethnicity, Gender and Sexuality Studies",
     ["Department of Bicultural-Bilingual Studies", "Department of Race, Ethnicity, Gender, and Sexuality Studies"]),
    # A college is a place too, with no department.
    ("Honors College", [None]),
    ("Engineering/Integrated Design", [None]),
    # An office is no place.
    ("Dean's Office", []),
    # The catalog still has this name, with no courses.
    ("Electrical & Computer Engineering", ["Department of Electrical Engineering"]),
    ("Electrical and Computer Engineering", ["Department of Electrical Engineering"]),
])
def test_every_sources_name_becomes_the_catalogs(name, places):
    assert [home["department"] for home in homes(name)] == places


@pytest.mark.parametrize("directory, faculty, graded, department", [
    # Ram Krishnan's newest classes were run by Computer Science.
    (["Computer Engineering"], ["Department of Computer Engineering"], ["Computer Science"], "Department of Computer Engineering"),
    # The directory is more current than the faculty page.
    (["Finance"], ["Department of Accounting"], [], "Department of Finance"),
    (["Dean's Office"], ["Department of Accounting"], ["Finance"], "Department of Accounting"),
    # Aimin Liu's faculty page only has the college.
    ([], ["College of Sciences"], ["Biology, Health, & Environment"], "Department of Biology, Health, and the Environment"),
    # In two departments: the one the grades say, or else the first.
    (["Accounting", "Finance"], [], ["Finance"], "Department of Finance"),
    (["Accounting", "Finance"], [], ["Computer Science"], "Department of Accounting"),
])
def test_the_most_current_department_wins(directory, faculty, graded, department):
    home = professor_home(homes(*directory), homes(*faculty), homes(*graded))
    assert home and home["department"] == department


def test_a_professor_with_no_department_can_have_a_college():
    assert professor_home([], [], homes("Honors College")) == {"college": "Honors College", "department": None}
    # The directory's college, for somebody in an office.
    assert professor_home(homes("Student Success Center", "Carlos Alvarez College of Business"), [], []) == {
        "college": "Carlos Alvarez College of Business", "department": None,
    }
    assert professor_home([], [], []) is None


@pytest.mark.parametrize("directory, faculty, titles", [
    # Ram Krishnan: every title is kept.
    (["Professor", "Department Chair", "Lutcher Brown Endowed Chair in Cybersecurity"], ["Professor and Department Chair"],
     ["Professor", "Department Chair", "Lutcher Brown Endowed Chair in Cybersecurity"]),
    # John Heaps: the directory is the current one.
    (["Associate Professor of Instruction"], ["Assistant Professor of Instruction"], ["Associate Professor of Instruction"]),
    # Wenbo Wu: listed twice, and the rank is last.
    (["Graham Weston Endowed Professor", "Associate Professor"] * 2, [], ["Associate Professor", "Graham Weston Endowed Professor"]),
    # Eric Brey: the directory has no rank, and the faculty page's title already says "Dean".
    (["Dean", "David and Jennifer Spencer Distinguished Chair"], ["Professor and Dean"],
     ["Professor and Dean", "David and Jennifer Spencer Distinguished Chair"]),
    # Harry Millwater: an endowed title isn't a rank.
    (["Samuel G. Dawson Endowed Professor"], ["Professor"], ["Professor", "Samuel G. Dawson Endowed Professor"]),
    # Elizabeth Olvera and Debra Pena: the directory's rank is shortened, or isn't first.
    (["Asst Professor of Practice"], ["Senior Lecturer"], ["Asst Professor of Practice"]),
    (["Program Director, Associate Professor of Instruction"], ["Professor of Instruction and Program Director"],
     ["Program Director, Associate Professor of Instruction"]),
    # Daniel Sass: a title that starts with the rank goes before one that only has it.
    (["Associate Dean for Graduate Studies, Associate Professor", "Professor"], [],
     ["Professor", "Associate Dean for Graduate Studies, Associate Professor"]),
    # Mehdi Shadaram and Aimin Liu are retired.
    (["Emeritus Professor"], ["Professor"], ["Emeritus Professor"]),
    ([], ["Professor Emeritus"], ["Professor Emeritus"]),
    ([], [], []),
])
def test_a_professors_titles_start_with_their_rank(directory, faculty, titles):
    assert professor_titles(directory, faculty) == titles


def test_a_professor_gets_a_place_and_titles_but_no_email():
    def matches(**directory):
        return Matches(directory=directory, faculty={}, unsure=[], to_read=[], counts={})

    professors = {
        "Heaps": {"department": "Computer Science", "courses": {"CS 2123": {}}, "rmp": []},
        "New": {"department": None, "courses": {}, "rmp": []},
        "Odd": {"department": "Underwater Basketry", "courses": {}, "rmp": []},
    }
    heaps = Person("John Heaps, Ph.D.", None, "john.heaps@utsa.edu", ["Computer Science"], ["College of AI, Cyber and Computing"], ["Associate Professor of Instruction"])
    output, unknown = with_homes_and_titles(professors, matches(Heaps=[heaps]), PLACES)
    assert output["Heaps"] == {
        "college": "College of AI, Cyber and Computing",
        "department": "Department of Computer Science",
        "titles": ["Associate Professor of Instruction"],
        "courses": {"CS 2123": {}},
        "rmp": [],
    }
    assert output["New"] == {"college": None, "department": None, "titles": [], "courses": {}, "rmp": []}
    # A made-up name nobody has settled is reported.
    assert unknown == ["Underwater Basketry"]

    # Somebody in an office gets the directory's college, and the office isn't reported.
    office = Person("Office", None, None, ["Student Success Center"], ["Carlos Alvarez College of Business"])
    output, unknown = with_homes_and_titles(professors, matches(New=[office]), PLACES)
    assert (output["New"]["college"], output["New"]["department"]) == ("Carlos Alvarez College of Business", None)
    assert unknown == ["Underwater Basketry"]


def test_somebody_only_on_a_faculty_page_gets_its_department_and_title():
    # The grades still have Eric Ortega in Computer Engineering.
    professors = {"Eric Ortega": {"department": "Computer Engineering", "courses": {}, "rmp": []}}
    ortega = Person("Ortega, Eric", None, departments=["Department of Electrical Engineering"], titles=["Lecturer"])
    matches = Matches(directory={}, faculty={"Eric Ortega": [ortega]}, unsure=[], to_read=[], counts={})
    output, _ = with_homes_and_titles(professors, matches, PLACES)
    assert output["Eric Ortega"]["department"] == "Department of Electrical Engineering"
    assert output["Eric Ortega"]["titles"] == ["Lecturer"]
