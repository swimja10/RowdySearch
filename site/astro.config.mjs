// Astro's settings for the site. package.json runs a script before and after each build (npm
// runs "prebuild" before "build" and "postbuild" after it on its own):
//   npm run build    scripts/update-slugs.mjs, then Astro's build, then scripts/check-site.mjs
//   npm run deploy   the build, then the upload (wrangler), then scripts/indexnow.mjs
import react from "@astrojs/react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";
import { fileURLToPath } from "node:url";

// Plotly's "cartesian" build, which has box plots. See "alias" below.
const PLOTLY_CARTESIAN = "./node_modules/plotly.js-cartesian-dist-min/plotly-cartesian.min.js";
const plotly = fileURLToPath(new URL(PLOTLY_CARTESIAN, import.meta.url));

export default defineConfig({
  // Also written in src/data/site.ts, scripts/check-site.mjs and scripts/indexnow.mjs.
  site: "https://rowdysearch.com",
  // Every page is a folder with an index.html in it, so its address ends in a slash.
  // scripts/check-site.mjs and scripts/indexnow.mjs count on that.
  trailingSlash: "always",
  build: { format: "directory" },
  // A page starts loading when its link is pointed at or touched, so the click feels instant.
  prefetch: { prefetchAll: true, defaultStrategy: "hover" },
  // React is only for Analytical Mode (/compare/), which reuses the extension's components.
  integrations: [react()],
  vite: {
    plugins: [tailwindcss()],
    resolve: {
      // The extension's components in ../src sit next to their own copy of these packages.
      // Two copies of React break it, so every import of these gets the site's copy.
      dedupe: ["react", "react-dom", "tailwind-merge"],
      alias: {
        // The extension's charts import Plotly's "basic" build, which has no box plots. Here
        // they get the "cartesian" build instead. It is given as a full path because the
        // import comes from ../src, where this package isn't installed.
        "plotly.js-basic-dist": plotly,
      },
    },
    // Lets `npm run dev` serve files from outside site/: the shared code in ../src and
    // ../data/professors.json. (A build doesn't need this.)
    server: { fs: { allow: [".."] } },
  },
});
