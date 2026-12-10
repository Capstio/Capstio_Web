// Prices set by the owner, in USD. The plan cards on /pricing and the JSON-LD
// offers both read them from here so the page and search engines never
// disagree. `period` is an ISO 8601 duration for structured data; null means
// no billing period (the Free plan). Limits are shown in the copy through
// placeholders (see pricingCopyValues below).
import { fill } from "./i18n";

export const currency = "USD";

export const planIds = ["free", "pro", "team"] as const;
export type PlanId = (typeof planIds)[number];

export const plans = {
  free: { price: 0, period: null, activeServers: 1, switchDays: 7 },
  pro: { price: 49, macs: 2, updatesYears: 1 },
  team: { price: 8, period: "P1M", yearlyPrice: 80, yearlyPeriod: "P1Y" },
} as const;

// Optional yearly update renewal. The app keeps running without it.
export const updateRenewal = { price: 25 } as const;
export const trialDays = 14;

// Public on purpose: it changes the rendered output, not a secret. Read at
// build time (Next inlines NEXT_PUBLIC_*), so switching it on needs a
// redeploy, not a code change. There is no launch date, so there is no
// automatic expiry: this flag is the on/off switch.
export const foundingOffer = {
  enabled: process.env.NEXT_PUBLIC_FOUNDING_OFFER === "true",
  price: 35,
  updatesYears: 2,
  buyerCap: 500,
  windowMonths: 6,
} as const;

// Effective Pro price and update window: the founding offer replaces both
// while it is on. Cards and JSON-LD price Pro through proPrice and
// proUpdatesYears and nothing else.
export const proPrice = foundingOffer.enabled ? foundingOffer.price : plans.pro.price;
export const proUpdatesYears = foundingOffer.enabled
  ? foundingOffer.updatesYears
  : plans.pro.updatesYears;

// Values for {placeholders} in dictionary copy, so no price or limit is ever
// typed into a dictionary. Founding values stay unused while the flag is off
// because their copy is not rendered.
export const pricingCopyValues: Record<string, string | number> = {
  free: plans.free.price,
  pro: proPrice, // effective: 35 while the founding flag is on
  proBase: plans.pro.price, // list price 49, for "35 instead of 49"
  team: plans.team.price,
  teamYearly: plans.team.yearlyPrice,
  renewal: updateRenewal.price,
  days: trialDays,
  activeServers: plans.free.activeServers,
  switchDays: plans.free.switchDays,
  macs: plans.pro.macs,
  updatesYears: proUpdatesYears, // effective: 2 while the flag is on
  // English plural suffix for "{updatesYears} year{updatesYearsSuffix}"; the
  // Vietnamese copy says "năm" and ignores it.
  updatesYearsSuffix: proUpdatesYears === 1 ? "" : "s",
  founding: foundingOffer.price,
  foundingUpdatesYears: foundingOffer.updatesYears,
  foundingBuyers: foundingOffer.buyerCap,
  foundingMonths: foundingOffer.windowMonths,
};

export function fillPricing(text: string): string {
  return fill(text, pricingCopyValues);
}
