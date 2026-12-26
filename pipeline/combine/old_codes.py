"""Course codes UTSA changed that a person has to settle. course_codes.py reads these lists.

Most old codes settle themselves: the new course's catalog description says "Formerly BIO 1033".
Every run of combine_data.py prints the codes that can't be settled that way. Add each one to
MOVED or KEPT, and run it again.
"""

# Whole subjects that got a new name. The number stays the same: IS 5143 is now ISC 5143.
RENAMED_SUBJECTS = {"IS": "ISC"}

# Old code -> what it is now. It's a list because one course can become two. Then its
# sections are listed under both. If each section belongs to only one of them, it goes in KEPT.
MOVED = {
    # Two courses now, and both of them say "Formerly" this one.
    "EE 3463": ["CPE 2583", "EE 2583"],
    # Several courses say "Formerly" this one, and it became one of them.
    "BIO 3362": ["BCH 3312"],
    "BIO 4823": ["NDRB 4823"],
    "CE 5023": ["CE 5193"],
    "KAH 5093": ["KIN 5093"],
    "KAH 5123": ["KIN 5123"],
    "KAH 5353": ["HTH 5353"],
    "KAH 5363": ["HTH 5363"],
    "KAH 6973": ["KIN 6973"],
    "MOT 4143": ["MGT 4143"],
    "MS 4333": ["SCM 4333"],
    "MS 4363": ["SCM 4363"],
    "NDRB 3213": ["BIO 3213"],
    "NDRB 3362": ["BCH 3312"],
    # The catalog still lists the old code too.
    "BIO 5123": ["NDRB 5123"],
    "POL 2703": ["POL 3803"],
    # No "Formerly" note, but the new course has the same title, says "Same as" the old one, or
    # has its number in a subject that others moved to.
    "BIO 7113": ["NDRB 7113"],
    "BLW 3523": ["RFD 3523"],
    "CME 2203": ["CME 3123"],
    "CME 3303": ["CME 2303"],
    "CS 6253": ["CS 6273"],
    "HUM 2043": ["FMS 2043"],
    "HUM 3203": ["FMS 3203"],
    "HUM 3613": ["FMS 3613"],
    "HUM 4013": ["FMS 4013"],
    "HUM 4023": ["FMS 4023"],
    "ME 3273": ["ISE 3653"],
    "ME 4503": ["ISE 4503"],
    "ME 4573": ["ISE 4573"],
    "ME 4583": ["ISE 4583"],
    "MS 4923": ["BAN 4913"],  # the run can't find this one: the subject and number both changed
    "MS 4953": ["SCM 4953"],
    "MSC 3013": ["MSC 3014"],
    "MSC 3023": ["MSC 3024"],
    "MSC 4013": ["MSC 4014"],
    "MSC 4023": ["MSC 4024"],
    "SET 4813": ["MKT 4813"],
    "SET 4923": ["MKT 4923"],
    "STA 4963": ["BAN 4393"],
}

# Looked at, and they stay as they are.
KEPT = {
    "BIO 3013",  # still its own course, with a new title
    "BIO 7143",  # split in two, and each professor went to only one: MMI 7143 or NDRB 7143
    "COM 5103",  # still its own course; four others came out of it
    "DA 6823",  # DA 6821 and DA 6822 are the same practicum for fewer credits
    "ES 4963",  # "Internship" isn't GEO 4963's "Internship"
    "IS 3053",  # gone before IS became ISC, so there was never an ISC 3053
    "IS 3453",  # gone before IS became ISC, so there was never an ISC 3453
    "KAH 6953",  # split in two, and each professor went to only one: HTH 6953 or KIN 6953
    "ME 6033",  # still its own course, and not the one ME 6833 used to be
    "MS 4913",  # split in two: BAN 4913 for business analytics, SCM 4913 for supply chain
    "MS 4933",  # split in two: BAN 4933 for business analytics, SCM 4933 for supply chain
    "SOC 5403",  # "Social Movements" isn't HTH 5403
}
