import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { withArrow } from "@/components/home/with-arrow";
import { PageSection } from "@/components/page/page-section";
import { PageShell } from "@/components/page/page-shell";
import { getGuideCopy, getPageCopy } from "@/lib/dictionaries";
import { hasLocale, localizePath } from "@/lib/i18n";
import { pageMetadata } from "@/lib/seo";
import { guideHref, guideSlugs, guidesHref, type GuideSlug } from "@/lib/site-nav";

function isGuideSlug(value: string): value is GuideSlug {
  return (guideSlugs as readonly string[]).includes(value);
}

export async function generateMetadata({ params }: PageProps<"/[lang]/guides">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const copy = await getPageCopy(lang, "guides");
  return pageMetadata(lang, guidesHref, copy.meta);
}

// The list of task guides, grouped by the tool they are about. Each card
// takes its title and one-line summary from the guide's own copy, so the list
// and the guide never disagree.
export default async function GuidesPage({ params }: PageProps<"/[lang]/guides">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();

  const copy = await getPageCopy(lang, "guides");
  const guides = new Map(
    await Promise.all(
      guideSlugs.map(async (slug) => [slug, await getGuideCopy(lang, slug)] as const),
    ),
  );

  return (
    <PageShell
      lang={lang}
      trail={[{ name: copy.title, path: guidesHref }]}
      title={copy.heading}
      intro={copy.intro}
      soon={copy.soon}
    >
      {copy.groups.map((group) => (
        <PageSection
          key={group.id}
          id={group.id}
          title={group.title}
          className="grid gap-4 md:grid-cols-2"
        >
          {group.guides.filter(isGuideSlug).map((slug) => {
            const guide = guides.get(slug);
            if (!guide) return null;
            return (
              <Link
                key={slug}
                href={localizePath(lang, guideHref(slug))}
                className="group flex h-full flex-col gap-3 rounded-lg border border-line bg-surface p-5 shadow-sm transition-colors hover:border-line-strong motion-reduce:transition-none"
              >
                <span className="text-base leading-6 font-semibold text-strong">{guide.title}</span>
                <span className="flex-1 text-sm leading-6 text-soft">{guide.summary}</span>
                <span className="text-[0.8125rem] font-medium text-kicker underline-offset-4 group-hover:underline">
                  {withArrow(copy.labels.read)}
                </span>
              </Link>
            );
          })}
        </PageSection>
      ))}
    </PageShell>
  );
}
