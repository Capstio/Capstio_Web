import type { MetadataRoute } from "next";
import { locales } from "@/lib/i18n";
import { indexedPages } from "@/lib/pages";
import { absoluteAlternates } from "@/lib/seo";

// One entry per indexed page (lib/pages) and language, each listing all its
// language versions. Coming-soon pages are left out until they have content,
// and a page written in only some languages (an untranslated Insights post)
// lists only those.
export default function sitemap(): MetadataRoute.Sitemap {
  return indexedPages.flatMap((page) => {
    const pageLocales = page.locales ?? locales;
    const all = absoluteAlternates(page.path);
    const languages = Object.fromEntries(pageLocales.map((locale) => [locale, all[locale]]));
    return pageLocales.map((locale) => ({
      url: all[locale],
      alternates: { languages },
    }));
  });
}
