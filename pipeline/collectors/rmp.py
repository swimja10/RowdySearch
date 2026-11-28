import time
from typing import Any, TypedDict

import requests

from collectors.common_format import save

URL = "https://www.ratemyprofessors.com/graphql"
UTSA_ID = "U2Nob29sLTE1MTY="  # UTSA's id on the site, "School-1516" in base64

# Asks for one page of UTSA's teachers, each with their 5 newest ratings. The answer
# comes back in the same shape, under "data"; pageInfo says where the next page starts.
QUERY = """
query TeacherSearchPaginationQuery($count: Int!, $cursor: String, $query: TeacherSearchQuery!) {
  search: newSearch {
    teachers(query: $query, first: $count, after: $cursor) {
      edges {
        node {
          id
          firstName
          lastName
          department
          avgRating
          avgDifficulty
          wouldTakeAgainPercent
          ratings(first: 5) {
            edges {
              node {
                class
                comment
              }
            }
          }
        }
      }
      pageInfo {
        hasNextPage
        endCursor
      }
      resultCount
    }
  }
}
"""

SESSION = requests.Session()
SESSION.headers.update(
    {
        "Content-Type": "application/json",
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Safari/537.36",
    }
)


class Review(TypedDict):
    course: str  # the site's "class", as the student typed it, like "WRC1013"
    comment: str


class Professor(TypedDict):
    """One professor as Rate My Professors lists them. A score the site has no
    number for is None."""

    name: str  # "Bulent Temel"
    department: str  # "Economics"
    avgRating: float | None  # 1 to 5
    avgDifficulty: float | None  # 1 to 5
    wouldTakeAgainPercent: float | None  # 0 to 100
    recentReviews: list[Review]  # of their 5 newest ratings, the ones with a comment


# Rate My Professors' id for the professor, like "VGVhY2hlci0yODE2NzQ0" -> the professor
Professors = dict[str, Professor]


def fetch_page(cursor: str, count: int) -> dict[str, Any]:
    body: dict[str, Any] = {
        "query": QUERY,
        "variables": {
            "count": count,
            "cursor": cursor,
            "query": {"text": "", "schoolID": UTSA_ID, "fallback": True},
        },
    }
    response: requests.Response = SESSION.post(URL, json=body, timeout=30)
    response.raise_for_status()
    return response.json()["data"]["search"]["teachers"]


def create_professor(teacher: dict[str, Any]) -> Professor | None:
    """Turns one teacher from the site into a Professor. Returns None when the
    teacher has nothing to show: no scores and no comments."""
    reviews: list[Review] = []
    for edge in teacher["ratings"]["edges"]:
        node: dict[str, Any] = edge["node"]
        comment: str = (node["comment"] or "").strip()
        if comment:
            reviews.append({"course": node["class"], "comment": comment})

    rating: float = teacher["avgRating"]
    difficulty: float = teacher["avgDifficulty"]
    take_again: float = teacher["wouldTakeAgainPercent"]

    # the site sends 0 for a rating or difficulty it has no number for, and -1 when
    # nobody said whether they would take the professor again
    if rating == 0 and difficulty == 0 and take_again == -1 and not reviews:
        return None

    return {
        "name": f"{teacher['firstName']} {teacher['lastName']}",
        "department": teacher["department"],
        "avgRating": None if rating == 0 else rating,
        "avgDifficulty": None if difficulty == 0 else difficulty,
        "wouldTakeAgainPercent": None if take_again == -1 else take_again,
        "recentReviews": reviews,
    }


def get_professors(count: int = 50, delay: float = 0.2) -> Professors:
    professors: Professors = {}
    cursor: str = ""
    has_next_page: bool = True
    page: int = 0

    while has_next_page:
        time.sleep(delay)
        teachers: dict[str, Any] = fetch_page(cursor, count)
        page += 1

        for edge in teachers["edges"]:
            node: dict[str, Any] = edge["node"]
            professor: Professor | None = create_professor(node)
            if professor is not None:
                professors[node["id"]] = professor

        cursor = teachers["pageInfo"]["endCursor"]
        has_next_page = teachers["pageInfo"]["hasNextPage"]

        if page % 10 == 0 or not has_next_page:
            print(f"page {page} | {len(professors)} kept of {teachers['resultCount']}")

    return professors


def collect_rmp() -> None:
    start: float = time.perf_counter()
    save(get_professors(), "rmp_data.json")
    print("RMP is done!")
    print(f"Took {time.perf_counter() - start:.1f}s\n")


if __name__ == "__main__":
    collect_rmp()
