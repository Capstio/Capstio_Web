import { CalendarCheck, Info } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { CommandConsole } from "@/components/home/command-equivalent";
import { DangerConsole } from "@/components/home/danger-demo";
import { withArrow } from "@/components/home/with-arrow";
import { CommandBlock } from "@/components/page/command-block";
import { FeatureLinkCard, FeaturePoints, PlaygroundVisual } from "@/components/page/feature-page";
import { PageSection } from "@/components/page/page-section";
import { PageShell } from "@/components/page/page-shell";
import { Container, Section } from "@/components/ui";
import { getDictionary, getGuideCopy, getPageCopy, type Dictionary } from "@/lib/dictionaries";
import { fill, hasLocale, localizePath, type Locale } from "@/lib/i18n";
import { absoluteUrl, jsonLd, pageMetadata } from "@/lib/seo";
import {
  featureKeys,
  guideHref,
  guideSlugs,
  guidesHref,
  technologyHref,
  technologyKeys,
  type FeatureKey,
  type GuideSlug,
  type TechnologyKey,
} from "@/lib/site-nav";

// Copy of one guide in src/dictionaries/pages/guides/<slug>.<locale>.json.
// Declaring the shape here checks every guide file against it, the way
// FeatureCopy does for the feature pages. Every command, file and output in
// these files was run for real on the system named in `tested`.
type Point = { title: string; body: string };
type GuideStep = {
  id: string;
  title: string;
  body: string;
  // Real commands, each with what it does and what its flags mean.
  commands?: readonly { command: string; caption: string }[];
  // A file the step writes, shown in full.
  file?: { path: string; content: string };
  // Real output of the step's commands, trimmed to the lines that matter.
  output?: string;
  note?: string;
};
type GuideCopy = {
  meta: { title: string; description: string };
  // Short title for the breadcrumb and the guide list.
  name: string;
  title: string;
  // The problem in one sentence, under the h1.
  problem: string;
  // One line for the guide list.
  summary: string;
  steps: readonly GuideStep[];
  mistakes: readonly Point[];
  capstio: {
    intro: string;
    visual?: string;
    points: readonly Point[];
    note?: string;
  };
  features: readonly string[];
  technology: readonly string[];
  // ISO date of the run, and the system it ran on.
  tested: { date: string; system: string };
};

// Only the slugs in lib/site-nav exist; any other slug is a 404 (the lookup
// below; cacheComponents rules out dynamicParams).
export function generateStaticParams() {
  return guideSlugs.map((guide) => ({ guide }));
}

function guideFor(slug: string): GuideSlug | undefined {
  return guideSlugs.find((known) => known === slug);
}

function isFeatureKey(value: string): value is FeatureKey {
  return (featureKeys as readonly string[]).includes(value);
}

function isTechnologyKey(value: string): value is TechnologyKey {
  return (technologyKeys as readonly string[]).includes(value);
}

async function loadGuide(lang: Locale, slug: GuideSlug): Promise<GuideCopy> {
  const guide: GuideCopy = await getGuideCopy(lang, slug);
  return guide;
}

// The date a guide was tested, in the reader's language. The ISO date is a
// calendar day, so it is formatted in UTC to keep the same day everywhere.
function formatDate(lang: Locale, iso: string): string {
  return new Intl.DateTimeFormat(lang === "vi" ? "vi-VN" : "en-US", {
    dateStyle: "long",
    timeZone: "UTC",
  }).format(new Date(`${iso}T00:00:00Z`));
}

function renderVisual(visual: string | undefined, home: Dictionary["home"]): ReactNode {
  switch (visual) {
    case "apps":
      return <PlaygroundVisual home={home} screen="apps" />;
    case "files":
      return <PlaygroundVisual home={home} screen="files" />;
    case "command":
      return <CommandConsole dict={home.command} />;
    case "danger":
      return <DangerConsole dict={home.danger} />;
    default:
      return null;
  }
}

// HowTo structured data from the visible steps, so the two cannot drift.
function howToJsonLd(lang: Locale, slug: GuideSlug, guide: GuideCopy) {
  const url = absoluteUrl(lang, guideHref(slug));
  return {
    "@context": "https://schema.org",
    "@type": "HowTo",
    name: guide.title,
    description: guide.problem,
    inLanguage: lang,
    url,
    step: guide.steps.map((step, index) => ({
      "@type": "HowToStep",
      position: index + 1,
      name: step.title,
      text: step.body,
      url: `${url}#${step.id}`,
    })),
  };
}

function Note({ label, children }: { label: string; children: string }) {
  return (
    <aside className="flex max-w-200 gap-3 rounded-lg border border-line bg-surface p-4">
      <Info aria-hidden="true" className="mt-0.5 size-4.5 shrink-0 text-tile-info" />
      <p className="text-sm leading-6 text-soft">
        <strong className="font-semibold text-strong">{label}</strong> {children}
      </p>
    </aside>
  );
}

function Listing({ label, children }: { label: string; children: string }) {
  return (
    <figure className="flex flex-col gap-2">
      <figcaption className="text-sm font-medium text-soft">{label}</figcaption>
      <pre className="overflow-x-auto rounded-xl border border-line bg-code px-4 py-3 font-mono text-[0.8125rem] leading-6 text-strong">
        <code>{children}</code>
      </pre>
    </figure>
  );
}

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/guides/[guide]">): Promise<Metadata> {
  const { lang, guide: slug } = await params;
  const key = guideFor(slug);
  if (!hasLocale(lang) || !key) return {};
  const guide = await loadGuide(lang, key);
  return pageMetadata(lang, guideHref(key), guide.meta);
}

export default async function GuidePage({ params }: PageProps<"/[lang]/guides/[guide]">) {
  const { lang, guide: slug } = await params;
  const key = guideFor(slug);
  if (!hasLocale(lang) || !key) notFound();

  const [guide, copy, technology, { home, features, footer }, common] = await Promise.all([
    loadGuide(lang, key),
    getPageCopy(lang, "guides"),
    getPageCopy(lang, "technology"),
    getDictionary(lang),
    getPageCopy(lang, "common"),
  ]);
  const { labels } = copy;
  const relatedFeatures = guide.features.filter(isFeatureKey);
  const relatedTopics = guide.technology.filter(isTechnologyKey);
  const topicPages: Partial<Record<TechnologyKey, { meta: { description: string } }>> =
    technology.pages;

  return (
    <PageShell
      lang={lang}
      trail={[
        { name: copy.title, path: guidesHref },
        { name: guide.name, path: guideHref(key) },
      ]}
      title={guide.title}
      intro={guide.problem}
      soon={copy.soon}
    >
      {guide.steps.map((step, index) => (
        <PageSection
          key={step.id}
          id={step.id}
          title={fill(labels.step, { n: index + 1, title: step.title })}
          intro={step.body}
        >
          {step.file && <Listing label={step.file.path}>{step.file.content}</Listing>}
          {step.commands?.map(({ command, caption }) => (
            <CommandBlock key={command} command={command} caption={caption} labels={common.copy} />
          ))}
          {step.output && <Listing label={labels.output}>{step.output}</Listing>}
          {step.note && <Note label={labels.note}>{step.note}</Note>}
        </PageSection>
      ))}

      <PageSection id="mistakes" title={labels.mistakes}>
        <FeaturePoints points={guide.mistakes} />
      </PageSection>

      <PageSection id="capstio" title={labels.capstio} intro={guide.capstio.intro}>
        {renderVisual(guide.capstio.visual, home)}
        <FeaturePoints points={guide.capstio.points} />
        {guide.capstio.note && <Note label={labels.note}>{guide.capstio.note}</Note>}
      </PageSection>

      {(relatedFeatures.length > 0 || relatedTopics.length > 0) && (
        <PageSection id="related" title={labels.related} className="grid gap-4 md:grid-cols-2">
          {relatedFeatures.map((featureKey) => (
            <FeatureLinkCard
              key={featureKey}
              lang={lang}
              featureKey={featureKey}
              features={features}
              more={labels.more}
            />
          ))}
          {relatedTopics.map((topic) => (
            <Link
              key={topic}
              href={localizePath(lang, technologyHref[topic])}
              className="group flex h-full flex-col gap-3 rounded-lg border border-line bg-surface p-5 shadow-sm transition-colors hover:border-line-strong motion-reduce:transition-none"
            >
              <span className="text-base leading-6 font-semibold text-strong">
                {footer.links[topic]}
              </span>
              {topicPages[topic] && (
                <span className="flex-1 text-sm leading-6 text-soft">
                  {topicPages[topic].meta.description}
                </span>
              )}
              <span className="text-[0.8125rem] font-medium text-kicker underline-offset-4 group-hover:underline">
                {withArrow(labels.more)}
              </span>
            </Link>
          ))}
        </PageSection>
      )}

      <Section surface="light" aria-label={labels.testedLabel} spacing="pb-6 lg:pb-10">
        <Container>
          <p className="flex items-start gap-2 text-sm leading-6 text-soft">
            <CalendarCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            {fill(labels.tested, {
              date: formatDate(lang, guide.tested.date),
              system: guide.tested.system,
            })}
          </p>
        </Container>
      </Section>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(howToJsonLd(lang, key, guide)) }}
      />
    </PageShell>
  );
}
