import { Button } from "../Button.tsx";
import { Reviews } from "../Reviews.tsx";
import { useLookup } from "../../context/useLookup.ts";
import type { ComparedItem } from "../../page.ts";
import { formatRating } from "../../utils/format.ts";
import type { SeriesData } from "../../utils/series.ts";

type ProfessorReviewsProps = {
  seriesData: SeriesData[];
  onOpen: (item: ComparedItem) => void;
};

// Rate My Professors reviews for every professor being compared, each in a box you can fold up
// (<details> is the browser's own fold-up box, and `open` starts it unfolded).
// Each professor's name links to their page in the sidebar.
export function ProfessorReviews({ seriesData, onOpen }: ProfessorReviewsProps) {
  // The reviews aren't in SeriesData: they come from useLookup (on the website, CompareApp.tsx is
  // what fills it).
  const { professors } = useLookup();

  // A whole course has no professor (null). One professor can be in several series, and a Set
  // keeps each name once, so each gets one box.
  const namesWithRepeats = seriesData
    .map((series) => series.professorName)
    .filter((name) => name !== null);
  const professorNames = [...new Set(namesWithRepeats)];

  if (professorNames.length === 0) {
    return (
      <p className="text-sm text-zinc-500">Add a professor to see what students say about them.</p>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {professorNames.map((name) => {
        const { rmp } = professors[name];
        const openProfessor = () => onOpen({ type: "professor", professorName: name });
        return (
          <details key={name} open className="rounded-xl border border-zinc-800 p-3">
            <summary className="cursor-pointer font-medium">
              <Button variant="link" onClick={openProfessor}>
                {name}
              </Button>
              <span className="text-zinc-400"> · {formatRating("RMP", rmp.rating)}</span>
            </summary>
            <div className="mt-3">
              <Reviews reviews={rmp.reviews} />
            </div>
          </details>
        );
      })}
    </div>
  );
}
