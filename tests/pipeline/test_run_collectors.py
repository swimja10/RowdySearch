"""Checks the order run_collectors.py runs everything in. Every step is a stand-in that only
writes down its name, so no site gets a request and no data file changes."""

import pytest

import run_collectors

COLLECTORS = [
    "collect_catalog",
    "collect_professors",
    "collect_directory",
    "collect_grades",
    "collect_rmp",
    "collect_syllabi",
    "collect_bluebook",
]


@pytest.fixture
def ran(tmp_path, monkeypatch):
    """The names of the steps that ran, in order."""
    steps = []
    for name in [*COLLECTORS, "combine_data", "collect_syllabus_emails"]:
        monkeypatch.setattr(run_collectors, name, lambda name=name: steps.append(name))
    monkeypatch.setattr(run_collectors, "TO_READ_FILE", tmp_path / "to_read.json")
    return steps


def test_it_combines_once_when_there_are_no_syllabi_to_read(ran):
    run_collectors.TO_READ_FILE.write_text("[]")
    run_collectors.run_pipeline()
    assert ran == [*COLLECTORS, "combine_data"]


def test_it_reads_the_syllabi_and_combines_again(ran):
    run_collectors.TO_READ_FILE.write_text('["one syllabus"]')
    run_collectors.run_pipeline()
    assert ran == [*COLLECTORS, "combine_data", "collect_syllabus_emails", "combine_data"]


def test_a_collector_that_fails_stops_the_run_before_combining(ran, monkeypatch):
    def refused():
        raise RuntimeError("403")

    monkeypatch.setattr(run_collectors, "collect_rmp", refused)
    with pytest.raises(RuntimeError):
        run_collectors.run_pipeline()
    assert ran == COLLECTORS[:4]
