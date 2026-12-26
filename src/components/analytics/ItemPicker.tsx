import { useState, type SubmitEvent } from "react";
import { Button } from "../Button.tsx";
import { useLookup } from "../../context/useLookup.ts";
import type { ComparedItem } from "../../page.ts";
import { search, type Match } from "../../searcher.ts";
import { findCourse } from "../../utils/courses.ts";
import { pageForSearch } from "../../utils/pageForSearch.ts";
import { MAX_SERIES } from "../../utils/series.ts";

type ItemPickerProps = {
  canAddMore: boolean;
  isAdded: (item: ComparedItem) => boolean;
  onAdd: (item: ComparedItem) => void;
};

// Search for something to compare, then add the professor, the whole course, or that one class.
// Pressing Enter adds the best match, picked the same way Enter works on the sidebar's search.
// (The "subject" in the search box's placeholder is a school subject, like MAT.)
export function ItemPicker({ canAddMore, isAdded, onAdd }: ItemPickerProps) {
  const { professors, searchIndex } = useLookup();
  const [query, setQuery] = useState("");
  // Each match is one professor teaching one course: match.professor is their name, match.course
  // its code.
  const results = search(searchIndex, query);

  function handleSubmit(event: SubmitEvent) {
    event.preventDefault();

    // The page Enter would open in the sidebar: a professor, course or class page, or null when
    // nothing matched. Those pages are the same things as ComparedItems, so it can be added as one.
    const bestItem = pageForSearch(query, results, professors);
    if (bestItem === null || !canAddMore || isAdded(bestItem)) return;
    onAdd(bestItem);
    setQuery("");
  }

  return (
    <div className="flex flex-col gap-2">
      <form onSubmit={handleSubmit}>
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="w-full rounded-lg bg-zinc-800 px-4 py-2 outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
          placeholder="Add a professor, class, or subject"
        />
      </form>
      {!canAddMore && (
        <span className="text-xs text-zinc-400">
          {`That's ${MAX_SERIES}, the most the charts can show. Remove one to add more.`}
        </span>
      )}
      {results.length > 0 && (
        <span className="text-xs text-zinc-400">
          {results.length} {results.length === 1 ? "match" : "matches"}, best first
        </span>
      )}
      {/* Every match, in a list that scrolls by itself so the charts stay in place. */}
      <div className="flex max-h-[32rem] flex-col gap-2 overflow-y-auto">
        {results.map((match) => (
          <MatchChoices
            key={`${match.professor} ${match.course}`}
            match={match}
            canAddMore={canAddMore}
            isAdded={isAdded}
            onAdd={onAdd}
          />
        ))}
      </div>
    </div>
  );
}

// The & means: everything in ItemPickerProps, plus the match to show.
type MatchChoicesProps = ItemPickerProps & {
  match: Match;
};

function MatchChoices({ match, canAddMore, isAdded, onAdd }: MatchChoicesProps) {
  const { professors } = useLookup();
  // The ! is safe: search only finds courses that the professor has taught.
  const course = findCourse(professors[match.professor], match.course)!;
  const choices: { label: string; item: ComparedItem }[] = [
    { label: "Professor", item: { type: "professor", professorName: match.professor } },
    { label: "Whole course", item: { type: "course", courseCode: match.course } },
    {
      label: "This class",
      item: { type: "class", professorName: match.professor, courseCode: match.course },
    },
  ];

  return (
    <div className="flex flex-col gap-2 rounded-xl bg-zinc-800 p-3">
      <span className="text-sm">
        {match.professor}{" "}
        <span className="text-zinc-400">
          · {course.code} {course.title}
        </span>
      </span>
      <div className="flex flex-wrap gap-1">
        {choices.map((choice) => (
          <Button
            key={choice.label}
            variant="secondary"
            className="text-xs"
            disabled={!canAddMore || isAdded(choice.item)}
            onClick={() => onAdd(choice.item)}>
            + {choice.label}
          </Button>
        ))}
      </div>
    </div>
  );
}
