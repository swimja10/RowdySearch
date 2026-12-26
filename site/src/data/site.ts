import { STORE_LINK } from "../../../src/utils/links.ts";

// Facts about the site that more than one page uses.
export const SITE_NAME = "RowdySearch";
// Also in astro.config.mjs, scripts/check-site.mjs and scripts/indexnow.mjs, which import
// nothing from src/.
export const SITE_URL = "https://rowdysearch.com";
export const CREATOR = "Jacob Swim";
export const CONTACT_EMAIL = "rowdysearch@gmail.com";

// Google reads "rowdysearch" as a misspelling of this, so search engines are told it's one name.
export const OTHER_NAME = "Rowdy Search";

// The extension links to its own Chrome store page too, so the link lives in the extension's code.
export const CHROME_LINK = STORE_LINK;
export const FIREFOX_LINK = "https://addons.mozilla.org/en-US/firefox/addon/rowdysearch/";

// RowdySearch's pages on other sites.
export const PROFILES = [
  "https://www.instagram.com/rowdysearch/",
  "https://devpost.com/software/rowdy-search",
  "https://github.com/swimja10/RowdySearch",
];

// The picture shown when a link to the site is sent in GroupMe, Discord, iMessage, and so on.
// scripts/make_preview_image.py draws it, at this size in pixels.
export const PREVIEW_IMAGE = `${SITE_URL}/preview.png`;
export const PREVIEW_IMAGE_WIDTH = 1200;
export const PREVIEW_IMAGE_HEIGHT = 630;
export const PREVIEW_IMAGE_DESCRIPTION =
  "RowdySearch: pick the right UTSA professor. Grade data, Bluebook, Rate My Professors, and syllabi, in one search.";

export const SEARCH_PLACEHOLDER = "Professor, class, or subject";

type NavLink = { href: string; label: string };

export const HEADER_LINKS: NavLink[] = [
  { href: "/subjects/", label: "Subjects" },
  { href: "/professors/", label: "Professors" },
  { href: "/compare/", label: "Compare" },
  { href: "/extension/", label: "Extension" },
  { href: "/about/", label: "About" },
];

export const FOOTER_LINKS: NavLink[] = [
  { href: "/subjects/", label: "Subjects" },
  { href: "/professors/", label: "Professors" },
  { href: "/compare/", label: "Compare" },
  { href: "/about/", label: "About" },
  { href: "/data/", label: "The data" },
  { href: "/extension/", label: "Extension" },
  { href: "/contact/", label: "Contact" },
  { href: "/privacy/", label: "Privacy" },
];

// One step of the trail at the top of a page, which components/Breadcrumbs.astro draws.
export type Crumb = {
  label: string;
  href?: string; // left out for the page you're on
};

export const DISCLAIMER =
  "RowdySearch is not affiliated with or endorsed by UTSA, Rate My Professors, or Simple Syllabus.";
