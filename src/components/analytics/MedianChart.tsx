import type { Data, Layout } from "plotly.js";
import { PlotlyChart } from "./PlotlyChart.tsx";
import { medianGrade, type LetterGrade } from "../../utils/grades.ts";
import type { SeriesData } from "../../utils/series.ts";
import { GRADES_WORST_FIRST, gradePosition } from "../../utils/statistics.ts";

type MedianChartProps = {
  seriesData: SeriesData[];
};

type MedianBar = {
  series: SeriesData;
  median: LetterGrade;
};

// One bar per series, as tall as its median grade, so medians are easy to compare.
// Each bar has its grade written on top, so there's no grade axis on the side.
export function MedianChart({ seriesData }: MedianChartProps) {
  // A series with no grades yet has no median, so it gets no bar.
  const bars: MedianBar[] = [];
  for (const series of seriesData) {
    const median = medianGrade(series.grades);
    if (median !== null) bars.push({ series, median });
  }

  if (bars.length === 0) {
    return <p className="text-sm text-zinc-500">None of these have grades released yet.</p>;
  }

  // All the bars are one entry in `data` (a "trace" to Plotly) with a list of colors, unlike the
  // grade distribution chart's entry per series. Each bar already has its name under it, so
  // there's no legend to draw.
  const data: Data[] = [
    {
      type: "bar",
      x: bars.map((bar) => bar.series.label),
      y: bars.map((bar) => gradePosition(bar.median)),
      text: bars.map((bar) => bar.median),
      textposition: "outside",
      cliponaxis: false,
      textfont: { color: "#f4f4f5", size: 15 }, // Tailwind's zinc-100, the color of the page's text
      marker: { color: bars.map((bar) => bar.series.color) },
      // %{x} and %{text} are this bar's name and grade. The empty <extra> hides the second
      // box Plotly would add beside the hover text.
      hovertemplate: "%{x}<br>Median Grade %{text}<extra></extra>",
    },
  ];

  const layout: Partial<Layout> = {
    showlegend: false,
    hovermode: "closest",
    // Less room than PlotlyChart's usual margin on the left and top: this chart has no grade axis
    // and no legend.
    margin: { l: 16, r: 16, t: 32, b: 56 },
    xaxis: { showgrid: false },
    // Bar heights still use the F-to-A+ scale (F = 1, A+ = 13), it just isn't drawn.
    // The + 1 leaves room above an A+ bar for its letter.
    yaxis: { visible: false, range: [0, GRADES_WORST_FIRST.length + 1] },
  };

  return <PlotlyChart data={data} layout={layout} className="h-80" />;
}
