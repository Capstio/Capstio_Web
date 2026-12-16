import { Check } from "lucide-react";
import { Container, DownloadButton, Section } from "@/components/ui";
import { cn } from "@/lib/cn";
import type { Dictionary } from "@/lib/dictionaries";
import { fillPricing, planIds, plans, proPrice, type PlanId } from "@/lib/pricing";
import { downloadHref } from "@/lib/site-nav";
import { LegMark } from "./leg-mark";

type PricingDict = Dictionary["home"]["pricing"];

// Founding copy lives in the /pricing page file, not the shared dictionary: the
// root layout hands the whole dictionary to the client-side header, so a shared
// string would ship in every page payload. The page passes this only while the
// flag is on, so an off offer has no text anywhere in the payload.
export type FoundingCopy = { badge: string; note: string; regularPrice: string };

const headingId = "pricing-heading";

// Figma strokes sit inside the frame and take no space; CSS borders do, so
// the paddings are 1px smaller than Figma (20 / 32).
const card = "flex flex-col gap-6 rounded-[20px] border p-4.75 lg:rounded-xl lg:p-7.75";

const priceClass = "text-5xl leading-12 font-semibold tracking-[-2px] text-strong";
const periodClass = "text-[0.9375rem] font-medium text-soft";

// Home section "Pricing": the Free, Pro and Team plans side by side from
// 1024px, stacked below. Prices come from lib/pricing, which also feeds the
// structured data, so the page and search engines show the same numbers. Pro
// is priced through proPrice, which folds in the founding offer while its flag
// is on. The Team card uses the call-to-action background to stand apart.
// Without `leg` (outside the home voyage) the overline shows no leg number.
export function Pricing({
  leg,
  dict,
  foundingCopy = null,
}: {
  leg?: string;
  dict: PricingDict;
  foundingCopy?: FoundingCopy | null;
}) {
  // Every visible string goes through fillPricing, so no number is typed here.
  const t = (s: string) => fillPricing(s);
  const price = (id: PlanId) => (id === "pro" ? proPrice : plans[id].price);

  return (
    <Section
      id="pricing"
      surface="light"
      aria-labelledby={headingId}
      spacing="py-10 lg:py-16"
    >
      <Container className="flex flex-col gap-8 lg:gap-12">
        <div data-reveal className="flex flex-col gap-4 lg:items-center lg:text-center">
          <LegMark leg={leg}>{dict.overline}</LegMark>
          <h2 id={headingId} className="type-h2 text-strong">
            {t(dict.title)}
          </h2>
          <p className="max-w-170 text-base leading-6 text-soft">{t(dict.subtitle)}</p>
        </div>

        <div data-reveal className="mx-auto grid w-full max-w-300 gap-4 lg:grid-cols-3 lg:gap-6">
          {planIds.map((id) => {
            const plan = dict.plans[id];
            const founding = id === "pro" ? foundingCopy : null;
            return (
              <div
                key={id}
                className={cn(
                  card,
                  id === "team"
                    ? "border-cta-line bg-(image:--sp-cta-bg)"
                    : "border-bento-line bg-bento-card",
                )}
              >
                <div className="flex flex-col gap-2">
                  <h3 className="text-lg leading-[1.375rem] font-semibold text-strong lg:text-xl lg:leading-6">
                    {t(plan.name)}
                  </h3>
                  <p className="text-sm leading-[1.3125rem] text-soft">{t(plan.description)}</p>
                </div>

                {founding && (
                  <p className="-mb-3 text-sm font-semibold text-kicker">{t(founding.badge)}</p>
                )}

                <div className="flex flex-col gap-1">
                  <p className="flex items-baseline gap-2">
                    {/* One text child: a split "$" + value would render as
                        $<!-- -->35 and break every price assertion. */}
                    <span className={priceClass}>{`$${price(id)}`}</span>
                    {founding && (
                      <s className="text-lg font-medium text-muted">
                        {/* Read out as “Regular price: $49”; aria-label is not
                            reliably exposed on <s>, which has no role. */}
                        <span className="sr-only">{`${t(founding.regularPrice)}: `}</span>
                        {`$${plans.pro.price}`}
                      </s>
                    )}
                    <span className={periodClass}>{t(plan.period)}</span>
                  </p>
                  {id === "team" && (
                    <p className="flex items-baseline gap-2">
                      <span className="text-sm font-medium text-soft">
                        {t(dict.plans.team.priceSeparator)}
                      </span>
                      <span className="text-2xl font-semibold tracking-[-1px] text-strong">
                        {`$${plans.team.yearlyPrice}`}
                      </span>
                      <span className={periodClass}>{t(dict.plans.team.yearlyPeriod)}</span>
                    </p>
                  )}
                </div>

                {founding && <p className="text-sm leading-5 text-soft">{t(founding.note)}</p>}

                {id === "team" ? (
                  <span className="inline-flex h-13 w-full items-center justify-center rounded-lg border border-cta-line text-base font-semibold text-soft">
                    {t(dict.plans.team.comingSoon)}
                  </span>
                ) : (
                  <DownloadButton href={downloadHref} size="lg" className="h-13 w-full">
                    {t(id === "free" ? dict.plans.free.cta : dict.plans.pro.cta)}
                  </DownloadButton>
                )}

                <hr className="border-bento-line" />

                <ul className="flex flex-col gap-3">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex gap-3">
                      <span
                        aria-hidden="true"
                        className="inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-tile-success/16 text-tile-success"
                      >
                        <Check className="size-3" strokeWidth={2.2} />
                      </span>
                      <span className="text-[0.9375rem] leading-5 text-strong">{t(feature)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </Container>
    </Section>
  );
}
