import { getPageCopy } from "@/lib/dictionaries";
import { defaultLocale } from "@/lib/i18n";
import { getInsights, insightHref, insightsFeedPath, insightsPath } from "@/lib/insights";
import { absoluteUrl, siteUrl } from "@/lib/seo";

// RSS 2.0 feed of the Insights posts at /insights/rss.xml. The proxy skips
// paths with a file extension, so this route lives outside the [lang]
// segment and serves the default language (English), whose posts sit at the
// root URLs. It reads only the post files, so it is prerendered at build
// time; lastBuildDate is the newest post date, not the clock, so an unchanged
// set of posts always produces the same feed.

const lang = defaultLocale;

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

// RFC 822 date, as RSS 2.0 requires, at midnight UTC of the post's day.
function rssDate(date: string): string {
  return new Date(`${date}T00:00:00Z`).toUTCString();
}

export async function GET() {
  const copy = await getPageCopy(lang, "insights");
  const posts = getInsights(lang);
  const newest = posts.reduce<string | undefined>(
    (latest, post) => (latest === undefined || post.updated > latest ? post.updated : latest),
    undefined,
  );

  const items = posts.map((post) => {
    const url = absoluteUrl(lang, insightHref(post.slug));
    return [
      "    <item>",
      `      <title>${escapeXml(post.title)}</title>`,
      `      <link>${escapeXml(url)}</link>`,
      `      <guid isPermaLink="true">${escapeXml(url)}</guid>`,
      `      <pubDate>${rssDate(post.date)}</pubDate>`,
      `      <description>${escapeXml(post.description)}</description>`,
      `      <category>${escapeXml(copy.categories[post.category].name)}</category>`,
      `      <dc:creator>${escapeXml(post.author)}</dc:creator>`,
      "    </item>",
    ].join("\n");
  });

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">',
    "  <channel>",
    `    <title>${escapeXml(copy.feed.title)}</title>`,
    `    <link>${escapeXml(absoluteUrl(lang, insightsPath))}</link>`,
    `    <description>${escapeXml(copy.feed.description)}</description>`,
    `    <language>${lang}</language>`,
    `    <atom:link href="${escapeXml(siteUrl + insightsFeedPath)}" rel="self" type="application/rss+xml"/>`,
    ...(newest ? [`    <lastBuildDate>${rssDate(newest)}</lastBuildDate>`] : []),
    ...items,
    "  </channel>",
    "</rss>",
    "",
  ].join("\n");

  return new Response(xml, {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  });
}
