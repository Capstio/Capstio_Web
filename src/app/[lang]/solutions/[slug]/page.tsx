import { Info } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ComingSoon, comingSoonMetadata } from "@/components/page/coming-soon";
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
  solutionHref,
  solutionKeys,
  type FeatureKey,
  type SolutionKey,
} from "@/lib/site-nav";

// Copy of one solution page in src/dictionaries/pages/solutions.<locale>.json
// (`pages.<solutionKey>`). Declaring the shape here makes the JSON checked
// against it, the way TechCopy does for the technology pages: every section
// carries only the fields its renderer reads. Partial because the group grows
// one page at a time; a key with no copy keeps the coming-soon placeholder.
type Point = { title: string; body: string };
type SolutionSection = {
  id: string;
  title: string;
  intro?: string;
  // Short facts, as a grid of cards.
  points?: readonly Point[];
  // A stated caveat of the page, shown as a callout.
  note?: string;
};
type SolutionCopy = {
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
  sections: readonly SolutionSection[];
  limits: { title: string; intro: string; items: readonly Point[] };
  related: readonly string[];
};

// Only the solutions in the navigation exist; any other slug is a 404 (the
// lookup below; cacheComponents rules out dynamicParams).
export function generateStaticParams() {
  return solutionKeys.map((key) => ({ slug: lastSegment(solutionHref[key]) }));
}

function solutionFor(slug: string): SolutionKey | undefined {
  return solutionKeys.find((key) => lastSegment(solutionHref[key]) === slug);
}

function isFeatureKey(value: string): value is FeatureKey {
  return (featureKeys as readonly string[]).includes(value);
}

// A solution page with its copy written, or undefined while it is still a
// coming-soon page.
async function loadSolutionCopy(lang: Locale, key: SolutionKey) {
  const copy = await getPageCopy(lang, "solutions");
  const pages: Partial<Record<SolutionKey, SolutionCopy>> = copy.pages;
  return pages[key];
}

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/solutions/[slug]">): Promise<Metadata> {
  const { lang, slug } = await params;
  const key = solutionFor(slug);
  if (!hasLocale(lang) || !key) return {};
  const page = await loadSolutionCopy(lang, key);
  if (page) return pageMetadata(lang, solutionHref[key], page.meta);
  const { solutions } = await getDictionary(lang);
  return comingSoonMetadata(lang, solutionHref[key], solutions[key].title);
}

export default async function SolutionPage({ params }: PageProps<"/[lang]/solutions/[slug]">) {
  const { lang, slug } = await params;
  const key = solutionFor(slug);
  if (!hasLocale(lang) || !key) notFound();

  const page = await loadSolutionCopy(lang, key);
  if (!page) {
    const { solutions } = await getDictionary(lang);
    return <ComingSoon lang={lang} path={solutionHref[key]} title={solutions[key].title} />;
  }

  // No `commands` block on this page, so `common.copy` is not needed here.
  const { solutions, features } = await getDictionary(lang);
  const related = page.related.filter(isFeatureKey);

  return (
    <PageShell
      lang={lang}
      // One crumb: there is no /solutions index page to link to. The label
      // comes from the navigation dictionary, not from footer.links: the
      // footer column lists these under `solutions`, but the page label is
      // the nav entry's own title.
      trail={[{ name: solutions[key].title, path: solutionHref[key] }]}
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
