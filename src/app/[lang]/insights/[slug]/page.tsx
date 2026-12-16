import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageShell } from "@/components/page/page-shell";
import { Container, Section } from "@/components/ui";
import { getDictionary, getPageCopy } from "@/lib/dictionaries";
import { fill, hasLocale, localizePath } from "@/lib/i18n";
import {
  formatInsightDate,
  getInsight,
  insightHref,
  insightLocales,
  insightSlugs,
  insightsPath,
} from "@/lib/insights";
import { blogPostingJsonLd, jsonLd, pageMetadata } from "@/lib/seo";
import { PostBody } from "./post-body";

// One page per post slug. A slug that has no file in the requested language
// is a 404 through the lookup below (cacheComponents rules out the
// dynamicParams export), so an untranslated post never renders in the other
// language. Cache Components needs at least one param here, which holds as
// long as one post exists; the index page links nothing until then.
export function generateStaticParams() {
  return insightSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/insights/[slug]">): Promise<Metadata> {
  const { lang, slug } = await params;
  if (!hasLocale(lang)) return {};
  const post = getInsight(lang, slug);
  if (!post) return {};
  return pageMetadata(lang, insightHref(slug), {
    title: post.title,
    description: post.description,
    available: insightLocales(slug),
    article: { publishedTime: post.date, modifiedTime: post.updated, author: post.author },
  });
}

export default async function InsightPostPage({ params }: PageProps<"/[lang]/insights/[slug]">) {
  const { lang, slug } = await params;
  if (!hasLocale(lang)) notFound();
  const post = getInsight(lang, slug);
  if (!post) notFound();

  const [copy, common, { home }] = await Promise.all([
    getPageCopy(lang, "insights"),
    getPageCopy(lang, "common"),
    getDictionary(lang),
  ]);
  const path = insightHref(slug);
  const categoryName = copy.categories[post.category].name;

  return (
    <PageShell
      lang={lang}
      trail={[
        { name: copy.title, path: insightsPath },
        { name: post.title, path },
      ]}
      title={post.title}
      intro={post.description}
    >
      <Section surface="light" spacing="pb-6 lg:pb-10">
        <Container>
          <article className="flex max-w-200 flex-col gap-8">
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 border-y border-line py-3 text-sm leading-6 text-soft">
              <span className="font-medium text-kicker">{categoryName}</span>
              <span aria-hidden="true">·</span>
              <span>
                {copy.post.published} <time dateTime={post.date}>{formatInsightDate(lang, post.date)}</time>
              </span>
              {post.updated !== post.date && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>
                    {copy.post.updated}{" "}
                    <time dateTime={post.updated}>{formatInsightDate(lang, post.updated)}</time>
                  </span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span>{fill(copy.post.readingTime, { minutes: post.readingTime })}</span>
              <span aria-hidden="true">·</span>
              <span>
                {copy.post.by} {post.author}
              </span>
            </p>

            <PostBody
              source={post.body}
              where={`src/content/insights/${slug}.${lang}.md`}
              lang={lang}
              labels={{ ...common.copy, output: copy.post.output }}
            />

            <Link
              href={localizePath(lang, insightsPath)}
              className="inline-flex w-fit items-center gap-2 text-sm font-medium text-kicker underline-offset-4 hover:underline"
            >
              <ArrowLeft aria-hidden="true" className="size-4" />
              {copy.post.back}
            </Link>
          </article>
        </Container>
      </Section>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLd(
            blogPostingJsonLd(lang, path, {
              title: post.title,
              description: post.description,
              date: post.date,
              updated: post.updated,
              author: post.author,
              section: categoryName,
              imageAlt: home.hero.videoAlt,
            }),
          ),
        }}
      />
    </PageShell>
  );
}
