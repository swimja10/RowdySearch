import { type SubmitEvent } from "react";
import { ClassCard } from "./ClassCard.tsx";
import { Home } from "./home/Home.tsx";
import { useLookup } from "../context/useLookup.ts";
import { search, type Match } from "../searcher.ts";
import { findCourse } from "../utils/courses.ts";
import { pageForSearch, withPageFirst } from "../utils/pageForSearch.ts";

type SearchPageProps = {
  query: string;
};

// What you type isn't kept in this component. It is the `query` of the search page in the page
// history (updateSearch changes it), so coming Back to this page shows what you had typed.
export function SearchPage({ query }: SearchPageProps) {
  const { professors, searchIndex, updateSearch, openPage } = useLookup();
  const results = search(searchIndex, query);
  // The one page that fits the search best (see pageForSearch.ts), or null when nothing matched.
  const pageEnterOpens = pageForSearch(query, results, professors);
  // The results on that page go first: if Enter opens a professor's page, their classes lead the
  // list.
  const resultsInOrder = withPageFirst(results, pageEnterOpens);

  // Pressing Enter in the box submits the form.
  function handleSubmit(event: SubmitEvent) {
    event.preventDefault(); // or the browser would reload the sidebar

    if (pageEnterOpens !== null) openPage(pageEnterOpens);
  }

  return (
    <div className="flex flex-col gap-3">
      <form onSubmit={handleSubmit}>
        <input
          autoFocus
          value={query}
          onChange={(event) => updateSearch(event.target.value)}
          className="w-full rounded-lg bg-zinc-800 px-4 py-2 outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
          placeholder="Professor, class, or subject"
        />
      </form>
      {query.trim() === "" ? <Home /> : <SearchResults query={query} results={resultsInOrder} />}
    </div>
  );
}

type SearchResultsProps = {
  query: string;
  results: Match[];
};

function SearchResults({ query, results }: SearchResultsProps) {
  const { professors } = useLookup();

  if (results.length === 0) {
    return <p className="py-12 text-center text-zinc-500">No matches for "{query}".</p>;
  }

  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm text-zinc-400">
        {results.length} {results.length === 1 ? "match" : "matches"} · press Enter to open the best
        one
      </span>
      {results.map((match) => {
        // The search index was built from `professors`, so every match's professor and course are
        // in it.
        const professor = professors[match.professor];
        const course = findCourse(professor, match.course)!;
        return (
          <ClassCard
            key={`${match.professor} ${match.course}`}
            professor={professor}
            course={course}
            detail={`${course.code} · ${course.title}`}
          />
        );
      })}
    </div>
  );
}
