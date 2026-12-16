import "server-only";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { hasLocale, type Locale } from "./i18n";

// Insights posts: one Markdown file per post and language in
// src/content/insights/<slug>.<locale>.md, with the frontmatter below. A post
// exists in a language only when its file for that language exists, so an
// untranslated post never appears in the other language's list, feed or
// sitemap.
//
// The files are read with synchronous fs calls on purpose: the pages and the
// RSS feed are prerendered at build time, and async file system access would
// stop prerendering under Cache Components. A malformed file fails the build
// with the file name and the field at fault, instead of shipping a broken
// post.

export const insightCategories = ["guides", "compare", "engineering", "product"] as const;
export type InsightCategory = (typeof insightCategories)[number];

export const insightsPath = "/insights";
export const insightsFeedPath = "/insights/rss.xml";
export const insightAuthor = "The Capstio Authors";

export type InsightMeta = {
  title: string;
  slug: string;
  // ISO dates (YYYY-MM-DD).
  date: string;
  updated: string;
  author: string;
  category: InsightCategory;
  // Minutes.
  readingTime: number;
  description: string;
  lang: Locale;
};

export type InsightPost = InsightMeta & { body: string };

const contentDir = path.join(process.cwd(), "src/content/insights");
const fileName = /^([a-z0-9]+(?:-[a-z0-9]+)*)\.([a-z]+)\.md$/;
const isoDate = /^\d{4}-\d{2}-\d{2}$/;

// Limits from the writing brief: titles fit a search result, descriptions
// fit a meta description.
const titleMax = 70;
const descriptionMin = 140;
const descriptionMax = 160;

function fail(file: string, message: string): never {
  throw new Error(`src/content/insights/${file}: ${message}`);
}

// The frontmatter is a flat list of `key: value` lines, the value optionally
// in double quotes, with an optional trailing `# comment` after an unquoted
// value. That is all a post needs, so no YAML library is pulled in.
function parseFrontmatter(file: string, source: string): { fields: Map<string, string>; body: string } {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(source);
  if (!match) fail(file, "missing the --- frontmatter block at the top");
  const fields = new Map<string, string>();
  for (const raw of match[1].split(/\r?\n/)) {
    const line = raw.trim();
    if (line === "" || line.startsWith("#")) continue;
    const pair = /^([A-Za-z]+):\s*(.*)$/.exec(line);
    if (!pair) fail(file, `cannot read frontmatter line "${line}"`);
    const [, key, rest] = pair;
    let value: string;
    if (rest.startsWith('"')) {
      const quoted = /^"((?:[^"\\]|\\.)*)"\s*(?:#.*)?$/.exec(rest);
      if (!quoted) fail(file, `unterminated quoted value for "${key}"`);
      value = quoted[1].replace(/\\(["\\])/g, "$1");
    } else {
      value = rest.replace(/\s+#.*$/, "").trim();
    }
    if (fields.has(key)) fail(file, `"${key}" is set twice`);
    fields.set(key, value);
  }
  return { fields, body: match[2] };
}

function isCategory(value: string): value is InsightCategory {
  return (insightCategories as readonly string[]).includes(value);
}

function validDate(value: string): boolean {
  if (!isoDate.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

function readPost(file: string, slugFromName: string, localeFromName: Locale): InsightPost {
  const source = readFileSync(path.join(contentDir, file), "utf8");
  const { fields, body } = parseFrontmatter(file, source);
  const field = (key: string): string => {
    const value = fields.get(key);
    if (value === undefined || value === "") fail(file, `"${key}" is required`);
    return value;
  };

  const title = field("title");
  if ([...title].length > titleMax) fail(file, `title is longer than ${titleMax} characters`);

  const slug = field("slug");
  if (slug !== slugFromName) fail(file, `slug "${slug}" does not match the file name`);

  const lang = field("lang");
  if (lang !== localeFromName) fail(file, `lang "${lang}" does not match the file name`);

  const date = field("date");
  const updated = field("updated");
  if (!validDate(date)) fail(file, `date "${date}" is not a YYYY-MM-DD date`);
  if (!validDate(updated)) fail(file, `updated "${updated}" is not a YYYY-MM-DD date`);
  if (updated < date) fail(file, "updated is earlier than date");

  const author = field("author");
  if (author !== insightAuthor) fail(file, `author must be "${insightAuthor}"`);

  const category = field("category");
  if (!isCategory(category)) {
    fail(file, `category must be one of ${insightCategories.join(", ")}`);
  }

  const readingTimeText = field("readingTime");
  const readingTime = Number(readingTimeText);
  if (!/^\d+$/.test(readingTimeText) || readingTime < 1) {
    fail(file, "readingTime must be a whole number of minutes");
  }

  const description = field("description");
  const descriptionLength = [...description].length;
  if (descriptionLength < descriptionMin || descriptionLength > descriptionMax) {
    fail(
      file,
      `description is ${descriptionLength} characters, it must be ${descriptionMin}-${descriptionMax}`,
    );
  }

  if (body.trim() === "") fail(file, "the post has no body");

  return {
    title,
    slug,
    date,
    updated,
    author,
    category,
    readingTime,
    description,
    lang: localeFromName,
    body,
  };
}

let cache: InsightPost[] | undefined;

// Every post in every language, newest first (then by slug, so the order is
// stable when two posts share a date).
function allPosts(): InsightPost[] {
  if (cache) return cache;
  const posts: InsightPost[] = [];
  for (const file of readdirSync(contentDir).sort()) {
    if (!file.endsWith(".md")) continue;
    const name = fileName.exec(file);
    if (!name) fail(file, "file name must be <slug>.<locale>.md");
    const [, slug, locale] = name;
    if (!hasLocale(locale)) fail(file, `unknown locale "${locale}"`);
    posts.push(readPost(file, slug, locale));
  }
  posts.sort((a, b) => (a.date === b.date ? a.slug.localeCompare(b.slug) : a.date < b.date ? 1 : -1));
  cache = posts;
  return posts;
}

// The posts written in one language, newest first, without their bodies.
export function getInsights(lang: Locale): InsightMeta[] {
  return allPosts()
    .filter((post) => post.lang === lang)
    .map(({ title, slug, date, updated, author, category, readingTime, description }) => ({
      title,
      slug,
      date,
      updated,
      author,
      category,
      readingTime,
      description,
      lang,
    }));
}

// One post in one language, or undefined when it is not written in that
// language.
export function getInsight(lang: Locale, slug: string): InsightPost | undefined {
  return allPosts().find((post) => post.lang === lang && post.slug === slug);
}

// Every slug that has at least one language, for generateStaticParams.
export function insightSlugs(): string[] {
  return [...new Set(allPosts().map((post) => post.slug))];
}

// The languages a post is written in.
export function insightLocales(slug: string): Locale[] {
  return allPosts()
    .filter((post) => post.slug === slug)
    .map((post) => post.lang);
}

export function insightHref(slug: string): string {
  return `${insightsPath}/${slug}`;
}

const dateLocales: Record<Locale, string> = { vi: "vi-VN", en: "en-US" };

// A post date as readers of a language write it, for example "December 1,
// 2026" or "1 tháng 12, 2026". Dates are calendar days, so UTC keeps them
// from shifting with the build machine's time zone.
export function formatInsightDate(lang: Locale, date: string): string {
  return new Intl.DateTimeFormat(dateLocales[lang], {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));
}
