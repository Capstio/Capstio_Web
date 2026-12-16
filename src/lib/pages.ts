import { competitorHref, competitorSlugs } from "./competitors";
import {
  featureHref,
  featureKeys,
  solutionHref,
  technologyHref,
  technologyKeys,
} from "./site-nav";

// Every route of the site, by path without a language prefix. "page" has real
// content and goes into the sitemap; "soon" is a short coming-soon page that
// carries noindex and stays out of the sitemap until it is written. The
// navigation pages read their paths from lib/site-nav, so changing a href
// there moves the sitemap entry with it; the rest are literal.
export type PageKind = "page" | "soon";

export type SitePage = { path: string; kind: PageKind };

export const sitePages: readonly SitePage[] = [
  { path: "/", kind: "page" },
  { path: "/pricing", kind: "page" },
  { path: "/faq", kind: "page" },
  { path: "/security", kind: "page" },
  { path: "/compare", kind: "page" },
  ...competitorSlugs.map((slug): SitePage => ({ path: competitorHref(slug), kind: "page" })),
  { path: "/release-notes", kind: "page" },
  { path: "/features", kind: "page" },
  ...featureKeys.map((key): SitePage => ({ path: featureHref[key], kind: "page" })),
  { path: "/download", kind: "page" },

  { path: solutionHref.agency, kind: "page" },
  { path: solutionHref.indie, kind: "page" },
  { path: solutionHref.startupOps, kind: "soon" },
  ...technologyKeys.map((key): SitePage => ({ path: technologyHref[key], kind: "page" })),
  { path: "/insights", kind: "soon" },
  { path: "/about", kind: "soon" },
  { path: "/brand", kind: "soon" },
  { path: "/privacy", kind: "soon" },
  { path: "/terms", kind: "soon" },
];

// Paths of the pages search engines should index, in sitemap order.
export const indexedPaths: string[] = sitePages
  .filter((page) => page.kind === "page")
  .map((page) => page.path);
