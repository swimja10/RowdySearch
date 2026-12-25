# Names that may be two professors

Made by `pipeline/combine_data.py`. Nothing here is split automatically.

Each name below has at least one sign that it covers two people:

1. They teach in two colleges with no subject or department in common.
2. Bluebook has the name with two different middle names.
3. Simple Syllabus has two instructors with the name.

Most are one person. A professor with a joint appointment teaches in two colleges, and
Simple Syllabus sometimes has the same person twice. Check before splitting anyone.

To split a name, add it to `data/professor_splits.json` and run `pipeline/combine_data.py` again.
Each person gets the departments whose sections are theirs, spelled as they are here.
If it's one person, add the name to `CHECKED_NAMES` in `pipeline/combine/matched_names.py`.

0 names.
