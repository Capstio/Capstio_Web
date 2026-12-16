import { Rss } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageSection } from "@/components/page/page-section";
import { PageShell } from "@/components/page/page-shell";
import { getPageCopy } from "@/lib/dictionaries";
import { fill, hasLocale, localizePath } from "@/lib/i18n";
import {
  formatInsightDate,
  getInsights,
  insightCategories,
  insightHref,
  insightsFeedPath,
  insightsPath,
} from "@/lib/insights";
import { collectionPageJsonLd, jsonLd, pageMetadata } from "@/lib/seo";
import { allFeaturesHref } from "@/lib/site-nav";
import { InsightList, type ListPost, type ListTab } from "./insight-list";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/insights">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const copy = await getPageCopy(lang, "insights");
  return pageMetadata(lang, insightsPath, {
    title: copy.meta.title,
    description: copy.meta.description,
    feed: { title: copy.feed.title, path: insightsFeedPath },
  });
}

// The Insights index: the posts written in this language (an untranslated
// post never shows in the other language), filtered by category, with the
// CollectionPage structured data built from the same list.
export default async function InsightsPage({ params }: PageProps<"/[lang]/insights">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const copy = await getPageCopy(lang, "insights");
  const posts = getInsights(lang);

  const listPosts: ListPost[] = posts.map((post) => ({
    slug: post.slug,
    href: localizePath(lang, insightHref(post.slug)),
    title: post.title,
    description: post.description,
    category: post.category,
    categoryName: copy.categories[post.category].name,
    dateTime: post.date,
    dateLabel: formatInsightDate(lang, post.date),
    readingLabel: fill(copy.list.readingTime, { minutes: post.readingTime }),
  }));
  const tabs: ListTab[] = (["all", ...insightCategories] as const).map((id) => ({
    id,
    name: copy.categories[id].name,
    description: copy.categories[id].description,
  }));

  return (
    <PageShell
      lang={lang}
      trail={[{ name: copy.title, path: insightsPath }]}
      title={copy.title}
      intro={copy.intro}
    >
      <PageSection id="posts" title={copy.list.title}>
        <InsightList
          posts={listPosts}
          tabs={tabs}
          labels={{
            tabs: copy.categories.label,
            count: copy.list.count,
            empty: {
              body: copy.empty.body,
              link: copy.empty.link,
              href: localizePath(lang, allFeaturesHref),
            },
            pagination: copy.pagination,
          }}
        />
        {/* Route handlers sit outside the [lang] segment, so the feed link is
            a plain anchor to the one feed path. */}
        <a
          href={insightsFeedPath}
          className="inline-flex w-fit items-center gap-2 text-sm font-medium text-kicker underline-offset-4 hover:underline"
        >
          <Rss aria-hidden="true" className="size-4" />
          {copy.feed.link}
        </a>
      </PageSection>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLd(
            collectionPageJsonLd(lang, insightsPath, {
              name: copy.meta.title,
              description: copy.meta.description,
              items: posts.map((post) => ({ name: post.title, path: insightHref(post.slug) })),
            }),
          ),
        }}
      />
    </PageShell>
  );
}
