from typing import Any

from bs4 import Tag


def must_find(parent: Tag, name: str | None = None, **attributes: Any) -> Tag:
    """parent.find(), for a tag the page always has. If it's missing, the page has changed, so
    this stops the run and says what was looked for."""
    tag: Tag | None = parent.find(name, **attributes)
    if tag is None:
        raise ValueError(f"The page has no {name or 'tag'} {attributes or ''}".strip())
    return tag
