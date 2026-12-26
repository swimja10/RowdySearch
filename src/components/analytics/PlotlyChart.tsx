// Draws one chart with the Plotly library. Every chart in Analytical Mode (and on the website's
// compare page) goes through this. Plotly's settings are listed at
// https://plotly.com/javascript/reference/
import { useEffect, useRef, useState } from "react";
// Types only. The charts download "plotly.js-basic-dist", which src/plotly-basic.d.ts gives these
// same types.
import type { Config, Data, Layout, LayoutAxis } from "plotly.js";
import { Button } from "../Button.tsx";

// The type of the Plotly library itself (what downloadPlotly gives back), to keep it in state.
type Plotly = typeof import("plotly.js-basic-dist").default;

// The sidebar's grays (Tailwind's zinc colors) as hex codes, which is how Plotly takes a color.
const ZINC_100 = "#f4f4f5";
const ZINC_300 = "#d4d4d8";
const ZINC_700 = "#3f3f46";
const ZINC_800 = "#27272a";

// Matches the sidebar: see-through background, light text, faint grid lines.
// (Partial<Layout> is a Layout with only some of its settings filled in.)
const DARK_LAYOUT: Partial<Layout> = {
  paper_bgcolor: "rgba(0, 0, 0, 0)",
  plot_bgcolor: "rgba(0, 0, 0, 0)",
  font: { color: ZINC_300, family: "system-ui, sans-serif", size: 13 },
  margin: { l: 64, r: 16, t: 40, b: 56 },
  // A row along the top, so it never covers the axis titles. (y: 1 is the top edge of the chart.)
  legend: { orientation: "h", x: 0, y: 1.02, yanchor: "bottom" },
  hoverlabel: { bgcolor: ZINC_800, bordercolor: ZINC_700, font: { color: ZINC_100 } },
  // Dragging on the chart does nothing (no zooming, selecting, or sliding the chart away).
  dragmode: false,
};

const AXIS_STYLE: Partial<LayoutAxis> = {
  gridcolor: ZINC_800,
  linecolor: ZINC_700,
  zerolinecolor: ZINC_700,
  automargin: true,
  // The axes stay put, so the whole chart is always in view.
  fixedrange: true,
};

const CONFIG: Partial<Config> = {
  displaylogo: false,
  responsive: true, // re-fit the chart whenever the window is resized
  doubleClick: false,
  // No "Share chart" button: it would upload the chart's data to Plotly's website.
  showSendToCloud: false,
  // Only keep Plotly's "download as a picture" button. The others zoom, slide, or select.
  modeBarButtonsToRemove: [
    "zoom2d",
    "pan2d",
    "select2d",
    "lasso2d",
    "zoomIn2d",
    "zoomOut2d",
    "autoScale2d",
    "resetScale2d",
  ],
};

// Plotly is 2.5 MB, so it's only downloaded when Analytical Mode first draws a chart, not every
// time the sidebar opens. Every chart waits on the same download.
let plotlyDownload: Promise<Plotly> | null = null;

// An event name we made up. Each chart is its own component, so sending this event on the window
// is how the Try again button on one chart reaches all of them.
const RETRY_EVENT = "rowdysearch:retry-charts";

function downloadPlotly(): Promise<Plotly> {
  if (plotlyDownload === null) {
    // import() written like a function call downloads the file when this line runs, and returns a
    // Promise. On the website this import gets Plotly's build with box plots instead (see
    // site/astro.config.mjs).
    plotlyDownload = import("plotly.js-basic-dist").then((module) => module.default);
    // Forget a download that failed, so Try again downloads it again. This catch is a side branch:
    // the Promise returned below still fails for the charts that are waiting on it.
    plotlyDownload.catch(() => {
      plotlyDownload = null;
    });
  }
  return plotlyDownload;
}

function retryAllCharts() {
  // The download that failed is already forgotten. A chart that was added after it failed may have
  // started another one, though. Drop that too, so Try again always starts a new download.
  plotlyDownload = null;
  window.dispatchEvent(new Event(RETRY_EVENT));
}

type PlotlyChartProps = {
  data: Data[];
  layout: Partial<Layout>;
  className?: string;
};

// Plotly isn't a React library: it draws into a plain <div>. So we hand it one with useRef,
// and redraw with useEffect whenever the data or layout change.
export function PlotlyChart({ data, layout, className = "h-80" }: PlotlyChartProps) {
  const chartRef = useRef<HTMLDivElement>(null);
  const [plotly, setPlotly] = useState<Plotly | null>(null);
  const [downloadFailed, setDownloadFailed] = useState(false);
  // Never shown. Adding 1 to it is what makes the download effect below run again.
  const [timesRetried, setTimesRetried] = useState(0);

  useEffect(() => {
    const tryAgain = () => {
      setDownloadFailed(false);
      setTimesRetried((count) => count + 1);
    };
    window.addEventListener(RETRY_EVENT, tryAgain);
    return () => window.removeEventListener(RETRY_EVENT, tryAgain);
  }, []);

  useEffect(() => {
    // Turns false when this chart goes away or Try again starts over, so a download that ends
    // later is ignored.
    let isCurrent = true;
    downloadPlotly()
      .then((loaded) => {
        // The arrow makes React store the library as it is: a setter that is handed a function
        // calls it instead.
        if (isCurrent) setPlotly(() => loaded);
      })
      .catch((error) => {
        console.error("RowdySearch: couldn't load the chart library.", error);
        if (isCurrent) setDownloadFailed(true);
      });
    return () => {
      isCurrent = false;
    };
  }, [timesRetried]);

  // Draw the chart, after every render (the charts make new data and layout objects each time).
  // That's fine: plotly.react (Plotly's own function, nothing to do with React) updates a chart it
  // already drew.
  useEffect(() => {
    if (plotly === null || chartRef.current === null) return;
    // The chart's own settings win over the dark ones. Each axis is merged separately, so a chart
    // that sets an axis title keeps the grid colors.
    const darkLayout = {
      ...DARK_LAYOUT,
      ...layout,
      xaxis: { ...AXIS_STYLE, ...layout.xaxis },
      yaxis: { ...AXIS_STYLE, ...layout.yaxis },
    };
    plotly.react(chartRef.current, data, darkLayout, CONFIG);
  }, [plotly, data, layout]);

  // Let Plotly clean up after itself when the chart goes away, in an effect of its own so it
  // doesn't run on every redraw. The div is saved in `chart` first: chartRef.current is already
  // null when the cleanup runs.
  useEffect(() => {
    const chart = chartRef.current;
    if (plotly === null || chart === null) return;
    return () => plotly.purge(chart);
  }, [plotly]);

  // plotly === null: a chart that has the library stays drawn, even if a Try again from another
  // chart fails.
  if (downloadFailed && plotly === null) {
    return (
      <div
        className={`flex w-full flex-col items-center justify-center gap-3 rounded-xl bg-zinc-800 text-sm text-zinc-300 ${className}`}>
        <p>The charts couldn't load.</p>
        <Button onClick={retryAllCharts}>Try again</Button>
      </div>
    );
  }

  return (
    <div ref={chartRef} className={`w-full ${className}`}>
      {plotly === null && (
        <p className="py-12 text-center text-sm text-zinc-500">Loading chart...</p>
      )}
    </div>
  );
}
