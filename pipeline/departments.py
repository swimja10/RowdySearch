"""What each source calls a department, and which of those names really are one."""

import re

# Real units, but everyone from every department teaches in them. They're only a professor's
# department when they teach nowhere else.
SHARED_UNITS = {"University College", "Honors College", "Air Force ROTC", "Army ROTC"}

# The grade spreadsheets cut department names off at 30 characters and abbreviate them.
# These are the ones that need writing out. Check a new one against UTSA's own list.
DEPARTMENT_NAMES = {
    "Biomedical & Chemical Engr": "Biomedical & Chemical Engineering",
    "Civi/Environ Engr&Constr Mngmt": "Civil & Environmental Engineering & Construction Management",
    "Educ Leadership & Policy Studi": "Educational Leadership & Policy Studies",
    "Electrical & Computer Engineer": "Electrical & Computer Engineering",
    "Engagement in Hum & Social Sci": "Engagement in Humanities & Social Sciences",
    "Info Systems & Cybersecurity": "Information Systems & Cybersecurity",
    "Interdisc Learning & Teaching": "Interdisciplinary Learning & Teaching",
    "Management Science & Statisti": "Management Science & Statistics",
    "Mech, Aerospace, & Indust Engr": "Mechanical, Aerospace, & Industrial Engineering",
    "Molecular Microbio&Immunology": "Molecular Microbiology & Immunology",
    "Neuroscience, Dev & Regen Bio": "Neuroscience, Developmental & Regenerative Biology",
    "Race/Ethn/Gender/Sexuality Sts": "Race, Ethnicity, Gender, & Sexuality Studies",
}

# What the grade spreadsheets and the directory call a place -> what the catalog calls it.
# THIS IS WRITTEN AND CHECKED BY HAND. A name that only differs by "&" or "Department of" doesn't
# need a line (see plain_name). When a run prints a new name, add it here or to NOT_IN_CATALOG.
CATALOG_NAMES = {
    # The same department in other words.
    "Air Force ROTC": "Air Force Reserve Officer Training Corps (AFROTC) Program",
    "Army ROTC": "Army Reserve Officer Training Corps (ROTC) Program",
    "Biomedical & Chemical Engineering": (
        "Department of Biomedical Engineering and Chemical Engineering"
    ),
    "Communication": "School of Communication, Language and Culture",
    "Engagement in Humanities & Social Sciences": (
        "Interdisciplinary School for Engagement in Humanities and Social Sciences"
    ),
    "Interdisciplinary School for Engagement": (
        "Interdisciplinary School for Engagement in Humanities and Social Sciences"
    ),
    "Modern Languages": "School of Communication, Language and Culture",
    "Modern Languages and Literatures": "School of Communication, Language and Culture",
    "Writing Program Faculty": "Writing Program",
    # Names UTSA stopped using.
    "Art & Art History": "School of Art",
    "Demography": "Department of Sociology and Demography",
    # It split in two, and everyone still listed under it taught Electrical Engineering.
    "Electrical & Computer Engineering": "Department of Electrical Engineering",
    "Electrical and Computer Engineering": "Department of Electrical Engineering",
    "Integrative Biology": "Department of Biology, Health, and the Environment",
    "Mechanical Engineering": "Department of Mechanical, Aerospace, and Industrial Engineering",
    "Sociology": "Department of Sociology and Demography",
    # Colleges.
    "Engineering/Integrated Design": "Klesse College of Engineering and Integrated Design",
    "Margie and Bill Klesse College of Engineering and Integrated Design": (
        "Klesse College of Engineering and Integrated Design"
    ),
}

# Places the catalog has no department for: offices, programs inside a department, and
# "Management Science & Statistics", which became two departments.
NOT_IN_CATALOG = {
    "Business Service Center",
    "Dean's Office",
    "Embrey Real Estate Finance and Development Program",
    "Engineering Education",
    "Faculty Success and Research",
    "Graduate Studies",
    "Management Science & Statistics",
    "Meet the Staff",
    "Student Success Center",
}

# What the spreadsheets list where a department would go when there isn't one.
NOT_DEPARTMENTS = ("Other", "Undeclared")


def is_department(department: str | None) -> bool:
    """False for what the spreadsheets list where a department would go but isn't one."""
    if not department or department in NOT_DEPARTMENTS:
        return False
    return not department.endswith("(Admin Unit)")


def written_out(department: str) -> str:
    """A department's name in full: "Info Systems & Cybersecurity" -> "Information Systems & Cybersecurity"."""
    return DEPARTMENT_NAMES.get(department, department)


def plain_name(name: str) -> str:
    """A name without what the sources write differently: "Biology, Health, & Environment" and
    "Department of Biology, Health, and the Environment" are both "biologyhealthandenvironment"."""
    name = re.sub(r"^(Department|School) of ", "", name)
    words = re.findall(r"[a-z]+", re.sub(r"[&+]", " and ", name).lower())
    return "".join(word for word in words if word != "the")
