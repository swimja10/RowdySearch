import { useState } from "react";
import type { Data, Layout } from "plotly.js";
import { PlotlyChart } from "./PlotlyChart.tsx";
import { Toggle } from "./Toggle.tsx";
import { formatStudentPercent } from "../../utils/format.ts";
import { countStudents, LETTER_GRADES } from "../../utils/grades.ts";
import type { SeriesData } from "../../utils/series.ts";
import { GRADES_WORST_FIRST, gradeDistribution } from "../../utils/statistics.ts";

type GradeDistributionChartProps = {
  seriesData: SeriesData[];
};

// How many students got each grade from F to A+, one line (or set of bars) per series.
export function GradeDistributionChart({ seriesData }: GradeDistributionChartProps) {
  const [inPercent, setInPercent] = useState(true);
  const [asLines, setAsLines] = useState(true);
  const [eachGrade, setEachGrade] = useState(true);
  // The "Each grade" Toggle's other choice: that grade or a better one. At or above B is B, B+,
  // A-, A and A+.
  const atOrAbove = !eachGrade;

  // A series with no letter grades yet would be a flat line at 0, which looks like real data.
  // Leave it off.
  const withGrades = seriesData.filter((series) => countStudents(series.grades, LETTER_GRADES) > 0);
  const withoutGrades = seriesData.filter((series) => !withGrades.includes(series));
  const namesWithoutGrades = withoutGrades.map((series) => series.label).join(", ");

  if (withGrades.length === 0) {
    return <p className="text-sm text-zinc-500">None of these have grades released yet.</p>;
  }

  const data: Data[] = withGrades.map((series) => {
    // Percents are out of everyone who got a letter grade or withdrew, as elsewhere in RowdySearch.
    const values = gradeDistribution(series.grades, { inPercent, atOrAbove });
    return {
      // A line chart in Plotly is "scatter" with mode "lines+markers". Bars ignore the mode.
      type: asLines ? "scatter" : "bar",
      mode: "lines+markers",
      name: series.label,
      x: GRADES_WORST_FIRST,
      y: values,
      // The hover text is rounded by RowdySearch, not Plotly, so it's the same number the sidebar
      // shows. customdata has one text per point, and "%{customdata}" tells Plotly to show that
      // text for the point.
      customdata: values.map((value) => {
        if (inPercent) return formatStudentPercent(value);
        return `${value.toLocaleString("en-US")} students`;
      }),
      hovertemplate: "%{customdata}",
      line: { color: series.color, width: 2 },
      marker: { color: series.color, size: 8 },
    };
  });

  const layout: Partial<Layout> = {
    barmode: "group", // bars side by side, not stacked
    hovermode: "x unified", // one hover box that lists every series for that grade
    xaxis: { title: { text: "Grade" }, type: "category" }, // the grades are names, not numbers
    yaxis: {
      title: { text: yAxisTitle(inPercent, atOrAbove) },
      ticksuffix: inPercent ? "%" : "",
      rangemode: "tozero", // always start at 0
    },
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        <Toggle choices={["Percent", "Students"]} firstIsOn={inPercent} onChange={setInPercent} />
        <Toggle choices={["Lines", "Bars"]} firstIsOn={asLines} onChange={setAsLines} />
        <Toggle
          choices={["Each grade", "At or above"]}
          firstIsOn={eachGrade}
          onChange={setEachGrade}
        />
      </div>
      <PlotlyChart data={data} layout={layout} className="h-96" />
      <span className="text-xs text-zinc-500">
        Out of everyone who got a letter grade or withdrew. Withdrawals (W) are in the table below.
        {withoutGrades.length > 0 && ` Not shown (no grades yet): ${namesWithoutGrades}.`}
      </span>
    </div>
  );
}

function yAxisTitle(inPercent: boolean, atOrAbove: boolean) {
  const measure = inPercent ? "% of students" : "Students";
  return atOrAbove ? `${measure} at or above` : measure;
}
