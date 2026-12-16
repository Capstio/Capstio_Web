import { competitorHref, competitorSlugs } from "./competitors";
import { insightHref, insightLocales, insightSlugs, insightsPath } from "./insights";
import type { Locale } from "./i18n";
import {
  featureHref,
  featureKeys,
  guideHref,
  guideSlugs,
  guidesHref,
  solutionHref,
  technologyHref,
  technologyKeys,
} from "./site-nav";

// Every route of the site, by path without a language prefix. "page" has real
// content and goes into the sitemap; "soon" is a short coming-soon page that
// carries noindex and stays out of the sitemap until it is written. The
// navigation pages read their paths from lib/site-nav, so changing a href
// there moves the sitemap entry with it; the rest are literal. Insights posts
// come from their Markdown files (lib/insights) and list only the languages
// they are written in; every other page exists in every language.
export type PageKind = "page" | "soon";

export type SitePage = { path: string; kind: PageKind; locales?: readonly Locale[] };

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
  { path: solutionHref.startupOps, kind: "page" },
  ...technologyKeys.map((key): SitePage => ({ path: technologyHref[key], kind: "page" })),
  { path: guidesHref, kind: "page" },
  ...guideSlugs.map((slug): SitePage => ({ path: guideHref(slug), kind: "page" })),
  { path: insightsPath, kind: "page" },
  ...insightSlugs().map(
    (slug): SitePage => ({ path: insightHref(slug), kind: "page", locales: insightLocales(slug) }),
  ),
  { path: "/about", kind: "page" },
  { path: "/brand", kind: "soon" },
  { path: "/privacy", kind: "soon" },
  { path: "/terms", kind: "soon" },
];

// The pages search engines should index, in sitemap order.
export const indexedPages: SitePage[] = sitePages.filter((page) => page.kind === "page");
