import { Info } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ComingSoon, comingSoonMetadata } from "@/components/page/coming-soon";
import { CommandBlock } from "@/components/page/command-block";
import { FeatureLinkCard, FeaturePoints } from "@/components/page/feature-page";
import { PageSection } from "@/components/page/page-section";
import { PageShell } from "@/components/page/page-shell";
import { Card } from "@/components/ui";
import { getDictionary, getPageCopy } from "@/lib/dictionaries";
import { hasLocale, type Locale } from "@/lib/i18n";
import { pageMetadata } from "@/lib/seo";
import {
  featureKeys,
  lastSegment,
  technologyHref,
  technologyKeys,
  type FeatureKey,
  type TechnologyKey,
} from "@/lib/site-nav";

// Copy of one technology page in src/dictionaries/pages/technology.<locale>.json
// (`pages.<technologyKey>`). Declaring the shape here makes the JSON checked
// against it, the way FeatureCopy does for the feature pages: every section
// carries only the fields its renderer reads.
type Point = { title: string; body: string };
type TechSection = {
  id: string;
  title: string;
  intro?: string;
  // Short facts, as a grid of cards.
  points?: readonly Point[];
  // Real commands, each with what it is for.
  commands?: readonly { command: string; caption: string }[];
  // A stated caveat of the page, shown as a callout.
  note?: string;
};
type TechCopy = {
  meta: { title: string; description: string };
  title: string;
  intro: string;
  labels: {
    more: string;
    related: string;
    note: string;
    // Closing band of a page whose build is not out yet: headline, text and
    // the label of the link to the release notes.
    soon: { title: string; body: string; cta: string };
  };
  sections: readonly TechSection[];
  limits: { title: string; intro: string; items: readonly Point[] };
  related: readonly string[];
};

// Only the technology pages in the footer exist; any other slug is a 404 (the
// lookup below; cacheComponents rules out dynamicParams).
export function generateStaticParams() {
  return technologyKeys.map((key) => ({ slug: lastSegment(technologyHref[key]) }));
}

function technologyFor(slug: string): TechnologyKey | undefined {
  return technologyKeys.find((key) => lastSegment(technologyHref[key]) === slug);
}

function isFeatureKey(value: string): value is FeatureKey {
  return (featureKeys as readonly string[]).includes(value);
}

// A technology page with its copy written, or undefined while it is still a
// coming-soon page. Partial because the JSON grows one page at a time.
async function loadTechnologyCopy(lang: Locale, key: TechnologyKey) {
  const copy = await getPageCopy(lang, "technology");
  const pages: Partial<Record<TechnologyKey, TechCopy>> = copy.pages;
  return pages[key];
}

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/technology/[slug]">): Promise<Metadata> {
  const { lang, slug } = await params;
  const key = technologyFor(slug);
  if (!hasLocale(lang) || !key) return {};
  const page = await loadTechnologyCopy(lang, key);
  if (page) return pageMetadata(lang, technologyHref[key], page.meta);
  const { footer } = await getDictionary(lang);
  return comingSoonMetadata(lang, technologyHref[key], footer.links[key]);
}

export default async function TechnologyPage({
  params,
}: PageProps<"/[lang]/technology/[slug]">) {
  const { lang, slug } = await params;
  const key = technologyFor(slug);
  if (!hasLocale(lang) || !key) notFound();

  const page = await loadTechnologyCopy(lang, key);
  if (!page) {
    const { footer } = await getDictionary(lang);
    return <ComingSoon lang={lang} path={technologyHref[key]} title={footer.links[key]} />;
  }

  const [{ footer, features }, common] = await Promise.all([
    getDictionary(lang),
    getPageCopy(lang, "common"),
  ]);
  const related = page.related.filter(isFeatureKey);

  return (
    <PageShell
      lang={lang}
      // One crumb: there is no /technology index page to link to.
      trail={[{ name: footer.links[key], path: technologyHref[key] }]}
      title={page.title}
      intro={page.intro}
      soon={page.labels.soon}
    >
      {page.sections.map((section) => (
        <PageSection
          key={section.id}
          id={section.id}
          title={section.title}
          intro={section.intro}
        >
          {section.points && section.points.length > 0 && <FeaturePoints points={section.points} />}
          {section.commands?.map(({ command, caption }) => (
            <CommandBlock key={command} command={command} caption={caption} labels={common.copy} />
          ))}
          {section.note && (
            <aside className="flex max-w-200 gap-3 rounded-lg border border-line bg-surface p-4">
              <Info aria-hidden="true" className="mt-0.5 size-4.5 shrink-0 text-tile-info" />
              <p className="text-sm leading-6 text-soft">
                <strong className="font-semibold text-strong">{page.labels.note}</strong>{" "}
                {section.note}
              </p>
            </aside>
          )}
        </PageSection>
      ))}

      <PageSection id="limits" title={page.limits.title} intro={page.limits.intro}>
        <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {page.limits.items.map((item) => (
            <li key={item.title}>
              <Card className="flex h-full flex-col gap-2 p-5">
                <h3 className="text-base leading-6 font-semibold text-strong">{item.title}</h3>
                <p className="text-sm leading-6 text-soft">{item.body}</p>
              </Card>
            </li>
          ))}
        </ul>
      </PageSection>

      {related.length > 0 && (
        <PageSection
          id="related"
          title={page.labels.related}
          className="grid gap-4 md:grid-cols-2"
        >
          {related.map((featureKey) => (
            <FeatureLinkCard
              key={featureKey}
              lang={lang}
              featureKey={featureKey}
              features={features}
              more={page.labels.more}
            />
          ))}
        </PageSection>
      )}
    </PageShell>
  );
}
