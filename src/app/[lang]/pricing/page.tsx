import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FaqList } from "@/components/home/faq";
import { Pricing } from "@/components/home/pricing";
import { withArrow } from "@/components/home/with-arrow";
import { PageSection } from "@/components/page/page-section";
import { PageShell } from "@/components/page/page-shell";
import { getDictionary, getPageCopy } from "@/lib/dictionaries";
import { hasLocale, localizePath } from "@/lib/i18n";
import { fillPricing, foundingOffer } from "@/lib/pricing";
import { absoluteUrl, jsonLd, pageMetadata, softwareApplicationJsonLd } from "@/lib/seo";
import { allFeaturesHref } from "@/lib/site-nav";
import { PlanComparisonTable, type ComparisonRow } from "./plan-comparison-table";

const path = "/pricing";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/pricing">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const copy = await getPageCopy(lang, "pricing");
  return pageMetadata(lang, path, {
    title: copy.meta.title,
    description: fillPricing(copy.meta.description),
  });
}

export default async function PricingPage({ params }: PageProps<"/[lang]/pricing">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const [{ home, header }, copy] = await Promise.all([
    getDictionary(lang),
    getPageCopy(lang, "pricing"),
  ]);
  const t = (s: string) => fillPricing(s);
  const questions = copy.questions.items.map((item) => ({
    question: t(item.question),
    answer: t(item.answer),
  }));
  const rows: ComparisonRow[] = copy.comparison.rows.map((row) => ({
    label: t(row.label),
    free: typeof row.free === "string" ? t(row.free) : row.free,
    pro: typeof row.pro === "string" ? t(row.pro) : row.pro,
    team: typeof row.team === "string" ? t(row.team) : row.team,
  }));
  // While the offer is off, pass no founding copy at all: the strings would
  // otherwise be serialized into the page payload even though nothing renders.
  const foundingCopy = foundingOffer.enabled
    ? { badge: copy.founding.badge, note: copy.founding.note, regularPrice: copy.founding.regularPrice }
    : null;

  return (
    <PageShell
      lang={lang}
      trail={[{ name: header.nav.pricing, path }]}
      title={copy.title}
      intro={t(copy.intro)}
    >
      <Pricing dict={home.pricing} foundingCopy={foundingCopy} />

      <PageSection id="comparison" title={t(copy.comparison.title)} intro={t(copy.comparison.intro)}>
        <PlanComparisonTable
          columns={copy.comparison.columns}
          rows={rows}
          labels={{ included: copy.comparison.included, notIncluded: copy.comparison.notIncluded }}
          caption={t(copy.comparison.title)}
        />
        <Link
          href={localizePath(lang, allFeaturesHref)}
          className="w-fit text-sm font-medium text-kicker underline-offset-4 hover:underline"
        >
          {withArrow(copy.comparison.allFeatures, "size-4")}
        </Link>
      </PageSection>

      <PageSection id="trial" title={t(copy.trial.title)}>
        <ul className="flex max-w-200 flex-col gap-3">
          {copy.trial.items.map((item) => (
            <li key={item} className="flex gap-3">
              <span
                aria-hidden="true"
                className="mt-2 size-1.5 shrink-0 rounded-full bg-tile-success"
              />
              <span className="text-[0.9375rem] leading-6 text-soft">{t(item)}</span>
            </li>
          ))}
        </ul>
      </PageSection>

      <PageSection id="renewal" title={t(copy.renewal.title)}>
        <p className="max-w-200 text-[0.9375rem] leading-6 text-soft">{t(copy.renewal.body)}</p>
      </PageSection>

      {foundingOffer.enabled && (
        <PageSection id="founding" title={t(copy.founding.title)}>
          <p className="max-w-200 text-[0.9375rem] leading-6 text-soft">{t(copy.founding.body)}</p>
        </PageSection>
      )}

      <PageSection id="questions" title={copy.questions.title}>
        <FaqList items={questions} name="pricing-faq" className="max-w-200" />
      </PageSection>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLd({
            "@context": "https://schema.org",
            "@graph": [
              softwareApplicationJsonLd(lang, {
                description: t(copy.meta.description),
                imageAlt: home.hero.videoAlt,
                planDescriptions: {
                  free: home.pricing.plans.free.description,
                  pro: home.pricing.plans.pro.description,
                  team: home.pricing.plans.team.description,
                },
                offersUrl: absoluteUrl(lang, path),
              }),
            ],
          }),
        }}
      />
    </PageShell>
  );
}
