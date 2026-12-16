import type { Metadata } from "next";
import { getDictionary } from "./dictionaries";
import { defaultLocale, localizePath, locales, type Locale } from "./i18n";
import { currency, plans, proPrice, type PlanId } from "./pricing";
import { downloadHref } from "./site-nav";

// Plan names as search engines see them (the same in every language).
const planNames: Record<PlanId, string> = { free: "Free", pro: "Pro", team: "Team" };

// Pro is sold once, so it has no billing period or priceSpecification: an
// ISO duration there would tell search engines this is an annual subscription.
// Its updates window is stated in the visible description instead.
// Team carries both its monthly and yearly price. The annotation is required:
// without it `plan` widens to string and planNames[row.plan] fails under strict.
type OfferRow = { plan: PlanId; price: number; period: string | null; availability?: string };
const notOnSale = "https://schema.org/PreOrder";
const offerRows: OfferRow[] = [
  { plan: "free", price: plans.free.price, period: plans.free.period },
  { plan: "pro", price: proPrice, period: null },
  { plan: "team", price: plans.team.price, period: plans.team.period, availability: notOnSale },
  {
    plan: "team",
    price: plans.team.yearlyPrice,
    period: plans.team.yearlyPeriod,
    availability: notOnSale,
  },
];

export const siteUrl = "https://capstio.app";
export const siteName = "Capstio";

// Open Graph locale of each language.
export const ogLocales: Record<Locale, string> = { vi: "vi_VN", en: "en_US" };

// Canonical URL and two-way hreflang links of one page (path without a
// language prefix). x-default points to the default language. A page written
// in only some languages (an untranslated Insights post) passes them as
// `available`, so no hreflang points at a page that does not exist; its
// x-default is then the default language if available, else the first one.
export function pageAlternates(
  lang: Locale,
  path: string,
  available: readonly Locale[] = locales,
): NonNullable<Metadata["alternates"]> {
  const languages: Record<string, string> = {};
  for (const locale of available) languages[locale] = localizePath(locale, path);
  const fallback = available.includes(defaultLocale) ? defaultLocale : (available[0] ?? lang);
  languages["x-default"] = localizePath(fallback, path);
  return { canonical: localizePath(lang, path), languages };
}

// Absolute URL of one page in one language.
export function absoluteUrl(lang: Locale, path: string): string {
  return siteUrl + localizePath(lang, path);
}

// Absolute URLs of one page in every language, for the sitemap.
export function absoluteAlternates(path: string): Record<Locale, string> {
  return Object.fromEntries(
    locales.map((locale) => [locale, siteUrl + localizePath(locale, path)]),
  ) as Record<Locale, string>;
}

// Serializes JSON-LD for a <script> tag. `<` is escaped so a value can never
// close the tag.
export function jsonLd(data: object): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

// Metadata of one sub-page: its own title and description, canonical and
// hreflang (pageAlternates), and the shared preview image with this page's
// title. Open Graph and Twitter are restated in full because a page's
// openGraph replaces the layout's instead of merging with it. `noindex`
// keeps a page out of search results (coming-soon pages); crawlers may still
// follow its links. `available` limits the language versions as in
// pageAlternates. `article` marks a post: Open Graph type article with its
// dates. `feed` links an RSS feed (absolute path) from the page's head.
export async function pageMetadata(
  lang: Locale,
  path: string,
  {
    title,
    description,
    noindex = false,
    available = locales,
    article,
    feed,
  }: {
    title: string;
    description: string;
    noindex?: boolean;
    available?: readonly Locale[];
    article?: { publishedTime: string; modifiedTime: string; author: string };
    feed?: { title: string; path: string };
  },
): Promise<Metadata> {
  const { home } = await getDictionary(lang);
  const fullTitle = `${title} · ${siteName}`;
  const images = [
    { url: "/hero/poster-light.jpg", width: 2200, height: 1238, alt: home.hero.videoAlt },
  ];
  const alternates = pageAlternates(lang, path, available);
  const shared = {
    siteName,
    title: fullTitle,
    description,
    url: localizePath(lang, path),
    locale: ogLocales[lang],
    alternateLocale: available.filter((l) => l !== lang).map((l) => ogLocales[l]),
    images,
  };
  return {
    title,
    description,
    authors: [{ name: "The Capstio Authors" }],
    alternates: feed
      ? { ...alternates, types: { "application/rss+xml": [{ title: feed.title, url: feed.path }] } }
      : alternates,
    openGraph: article
      ? {
          ...shared,
          type: "article",
          publishedTime: article.publishedTime,
          modifiedTime: article.modifiedTime,
          authors: [article.author],
        }
      : { ...shared, type: "website" },
    twitter: { card: "summary_large_image", title: fullTitle, description, images },
    ...(noindex && { robots: { index: false } }),
  };
}

// One step of a breadcrumb: its visible name and its path without a language
// prefix.
export type Crumb = { name: string; path: string };

// BreadcrumbList structured data of a page, from the home page to the page
// itself, matching the visible breadcrumb.
export function breadcrumbJsonLd(lang: Locale, trail: Crumb[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: trail.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.name,
      item: absoluteUrl(lang, crumb.path),
    })),
  };
}

// FAQPage structured data built from the visible questions, so the two
// cannot drift.
export function faqPageJsonLd(items: { question: string; answer: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: item.answer },
    })),
  };
}

const organizationId = `${siteUrl}/#organization`;

// The publisher as search engines see it on article and collection pages.
const publisherJsonLd = {
  "@type": "Organization",
  "@id": organizationId,
  name: siteName,
  url: siteUrl,
  logo: { "@type": "ImageObject", url: `${siteUrl}/apple-icon.png` },
};

// CollectionPage structured data of a list page, built from the visible
// items so the two cannot drift.
export function collectionPageJsonLd(
  lang: Locale,
  path: string,
  { name, description, items }: { name: string; description: string; items: { name: string; path: string }[] },
) {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name,
    description,
    url: absoluteUrl(lang, path),
    inLanguage: lang,
    publisher: publisherJsonLd,
    mainEntity: {
      "@type": "ItemList",
      itemListElement: items.map((item, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: item.name,
        url: absoluteUrl(lang, item.path),
      })),
    },
  };
}

// BlogPosting structured data of one post, from its frontmatter.
export function blogPostingJsonLd(
  lang: Locale,
  path: string,
  post: {
    title: string;
    description: string;
    date: string;
    updated: string;
    author: string;
    section: string;
    imageAlt: string;
  },
) {
  const url = absoluteUrl(lang, path);
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.description,
    datePublished: post.date,
    dateModified: post.updated,
    author: { "@type": "Organization", name: post.author, url: siteUrl },
    publisher: publisherJsonLd,
    inLanguage: lang,
    articleSection: post.section,
    url,
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    image: {
      "@type": "ImageObject",
      url: `${siteUrl}/hero/poster-light.jpg`,
      caption: post.imageAlt,
    },
  };
}

// The app as a SoftwareApplication node (no @context: it is meant for a
// @graph, see homeJsonLd). Offers mirror the visible pricing (lib/pricing)
// and carry the visible plan descriptions; `offersUrl` is the absolute URL
// of the page that shows them (by default the home page's #pricing).
export function softwareApplicationJsonLd(
  lang: Locale,
  {
    description,
    imageAlt,
    planDescriptions,
    // Offers are shown on /pricing, so that is where they point by default.
    offersUrl = absoluteUrl(lang, "/pricing"),
  }: {
    description: string;
    imageAlt: string;
    planDescriptions: Record<PlanId, string>;
    offersUrl?: string;
  },
) {
  return {
    "@type": "SoftwareApplication",
    "@id": `${siteUrl}/#app`,
    name: siteName,
    description,
    url: absoluteUrl(lang, "/"),
    applicationCategory: "DeveloperApplication",
    operatingSystem: "macOS 15 or later",
    softwareVersion: "0.1.0",
    downloadUrl: downloadHref,
    image: {
      "@type": "ImageObject",
      url: `${siteUrl}/hero/poster-light.jpg`,
      caption: imageAlt,
    },
    inLanguage: [...locales],
    publisher: { "@id": organizationId },
    offers: offerRows.map((row) => ({
      "@type": "Offer",
      name: planNames[row.plan],
      description: planDescriptions[row.plan],
      price: String(row.price),
      priceCurrency: currency,
      ...(row.period !== null && {
        priceSpecification: {
          "@type": "UnitPriceSpecification",
          price: String(row.price),
          priceCurrency: currency,
          billingDuration: row.period,
        },
      }),
      ...(row.availability !== undefined && { availability: row.availability }),
      url: offersUrl,
    })),
  };
}

// Structured data of the home page: the organization, the website and the
// app itself, linked by @id. `offersUrl` as in softwareApplicationJsonLd.
export function homeJsonLd(
  lang: Locale,
  description: string,
  imageAlt: string,
  planDescriptions: Record<PlanId, string>,
  offersUrl?: string,
) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": organizationId,
        name: siteName,
        url: siteUrl,
        logo: `${siteUrl}/apple-icon.png`,
        sameAs: ["https://github.com/Capstio"],
      },
      {
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,
        name: siteName,
        url: siteUrl,
        inLanguage: [...locales],
        publisher: { "@id": organizationId },
      },
      softwareApplicationJsonLd(lang, { description, imageAlt, planDescriptions, offersUrl }),
    ],
  };
}
