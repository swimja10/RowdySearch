// "plotly.js-basic-dist" is the small build of Plotly the charts download (see
// components/analytics/PlotlyChart.tsx). It has no TypeScript types of its own, so this file says
// it has the same types as the full "plotly.js", which come from the @types/plotly.js package.
declare module "plotly.js-basic-dist" {
  import * as Plotly from "plotly.js";
  export default Plotly;
}
