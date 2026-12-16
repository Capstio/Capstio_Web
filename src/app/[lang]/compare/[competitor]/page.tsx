import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FaqList } from "@/components/home/faq";
import { withArrow } from "@/components/home/with-arrow";
import { FeaturePoints } from "@/components/page/feature-page";
import { FactTable, VendorLink } from "@/components/page/fact-table";
import { PageSection } from "@/components/page/page-section";
import { PageShell } from "@/components/page/page-shell";
import {
  competitorFromSlug,
  competitorHref,
  competitorSlugs,
  competitorVendor,
  vendors,
  type CompetitorSlug,
} from "@/lib/competitors";
import { getDictionary, getPageCopy, type PageCopyId } from "@/lib/dictionaries";
import { fill, hasLocale, localizePath, type Locale } from "@/lib/i18n";
import { fillPricing } from "@/lib/pricing";
import { faqPageJsonLd, jsonLd, pageMetadata, siteName } from "@/lib/seo";

// Copy of one alternative page in
// src/dictionaries/pages/compare-<slug>.<locale>.json. Declaring the shape
// makes every file checked against it. Only what is specific to the
// competitor lives there; the Capstio column, the section headings and the
// comparison date sentence are shared, in compare.<locale>.json
// (`alternatives`), so the four pages cannot drift apart on Capstio's facts.
// Answers and Capstio cells may carry pricing placeholders ({pro}, {team}…),
// filled from lib/pricing so no Capstio price is typed into a dictionary.
type Point = { title: string; body: string };
type CompetitorCopy = {
  meta: { title: string; description: string };
  title: string;
  // The one-paragraph answer: who should stay, who should try Capstio.
  intro: string;
  // Only facts read from the vendor's public site on the comparison date.
  competitor: { platforms: string; price: string; covers: string };
  theyFit: readonly Point[];
  capstioFits: readonly Point[];
  moving: { intro: string; items: readonly string[] };
  faq: readonly { question: string; answer: string }[];
};

const copyIds = {
  serverbuddy: "compare-serverbuddy",
  "server-explorer": "compare-server-explorer",
  portainer: "compare-portainer",
  termius: "compare-termius",
} as const satisfies Record<CompetitorSlug, PageCopyId>;

function loadCopy(lang: Locale, slug: CompetitorSlug): Promise<CompetitorCopy> {
  return getPageCopy(lang, copyIds[slug]);
}

// Only the four listed competitors exist; any other slug is a 404 (the
// lookup below; cacheComponents rules out dynamicParams).
export function generateStaticParams() {
  return competitorSlugs.map((competitor) => ({ competitor }));
}

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/compare/[competitor]">): Promise<Metadata> {
  const { lang, competitor } = await params;
  const slug = competitorFromSlug(competitor);
  if (!hasLocale(lang) || !slug) return {};
  const page = await loadCopy(lang, slug);
  return pageMetadata(lang, competitorHref(slug), page.meta);
}

export default async function CompetitorPage({
  params,
}: PageProps<"/[lang]/compare/[competitor]">) {
  const { lang, competitor } = await params;
  const slug = competitorFromSlug(competitor);
  if (!hasLocale(lang) || !slug) notFound();

  const [{ header }, compare, page] = await Promise.all([
    getDictionary(lang),
    getPageCopy(lang, "compare"),
    loadCopy(lang, slug),
  ]);
  const vendor = vendors[competitorVendor[slug]];
  const labels = compare.alternatives;
  const named = (text: string) => fill(text, { name: vendor.name });
  const fillPoints = (points: readonly Point[]) =>
    points.map((point) => ({ title: fillPricing(point.title), body: fillPricing(point.body) }));
  const faq = page.faq.map((item) => ({
    question: fillPricing(item.question),
    answer: fillPricing(item.answer),
  }));
  const path = competitorHref(slug);

  return (
    <PageShell
      lang={lang}
      trail={[
        { name: header.nav.compare, path: "/compare" },
        { name: vendor.name, path },
      ]}
      title={page.title}
      intro={page.intro}
      soon={labels.soon}
    >
      <PageSection id="comparison" title={named(labels.caption)}>
        <p className="text-sm leading-6 text-soft">
          {named(labels.asOf)} <VendorLink name={named(labels.vendorLink)} url={vendor.url} />
        </p>
        <FactTable
          caption={named(labels.caption)}
          columns={[labels.columns.criterion, <VendorLink key="vendor" {...vendor} />, siteName]}
          rows={(["platforms", "price", "covers"] as const).map((row) => ({
            key: row,
            header: labels.rows[row],
            cells: [page.competitor[row], fillPricing(labels.capstio[row])],
          }))}
        />
      </PageSection>

      <PageSection id="they-fit" title={named(labels.theyFit)}>
        <FeaturePoints points={fillPoints(page.theyFit)} />
      </PageSection>

      <PageSection id="capstio-fits" title={labels.capstioFits}>
        <FeaturePoints points={fillPoints(page.capstioFits)} />
      </PageSection>

      <PageSection id="moving" title={named(labels.moving)} intro={page.moving.intro}>
        <ul className="flex max-w-200 list-disc flex-col gap-2 pl-5 text-base leading-7 text-soft marker:text-section-link">
          {page.moving.items.map((item) => (
            <li key={item}>{fillPricing(item)}</li>
          ))}
        </ul>
      </PageSection>

      <PageSection id="faq" title={labels.faq}>
        <FaqList items={faq} name={`faq-${slug}`} openFirst className="max-w-200" />
      </PageSection>

      <PageSection id="related" title={compare.related.title}>
        <Link
          href={localizePath(lang, "/compare")}
          className="type-small w-fit font-semibold text-section-link underline-offset-4 hover:underline"
        >
          {withArrow(labels.back, "size-4")}
        </Link>
      </PageSection>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(faqPageJsonLd(faq)) }}
      />
    </PageShell>
  );
}
