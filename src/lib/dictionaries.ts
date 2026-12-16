import "server-only";
import type { Locale } from "./i18n";
import type { GuideSlug } from "./site-nav";

const dictionaries = {
  vi: () => import("../dictionaries/vi.json").then((m) => m.default),
  en: () => import("../dictionaries/en.json").then((m) => m.default),
};

export type Dictionary = Awaited<ReturnType<(typeof dictionaries)["vi"]>>;

export const getDictionary = (locale: Locale): Promise<Dictionary> =>
  dictionaries[locale]();

// Copy of one sub-page, kept out of the shared dictionaries so pages can be
// written side by side: src/dictionaries/pages/<page>.<locale>.json. The type
// of each page comes from its vi file; the en file must have the same keys,
// or this file fails to typecheck. Imports stay static so the bundler ships
// only the file that is asked for.
type Loader<T> = () => Promise<T>;

function page<T>(vi: Loader<T>, en: Loader<NoInfer<T>>): Record<Locale, Loader<T>> {
  return { vi, en };
}

const loaders = {
  common: page(
    () => import("../dictionaries/pages/common.vi.json").then((m) => m.default),
    () => import("../dictionaries/pages/common.en.json").then((m) => m.default),
  ),
  "home-links": page(
    () => import("../dictionaries/pages/home-links.vi.json").then((m) => m.default),
    () => import("../dictionaries/pages/home-links.en.json").then((m) => m.default),
  ),
  pricing: page(
    () => import("../dictionaries/pages/pricing.vi.json").then((m) => m.default),
    () => import("../dictionaries/pages/pricing.en.json").then((m) => m.default),
  ),
  faq: page(
    () => import("../dictionaries/pages/faq.vi.json").then((m) => m.default),
    () => import("../dictionaries/pages/faq.en.json").then((m) => m.default),
  ),
  security: page(
    () => import("../dictionaries/pages/security.vi.json").then((m) => m.default),
    () => import("../dictionaries/pages/security.en.json").then((m) => m.default),
  ),
  compare: page(
    () => import("../dictionaries/pages/compare.vi.json").then((m) => m.default),
    () => import("../dictionaries/pages/compare.en.json").then((m) => m.default),
  ),
  "compare-serverbuddy": page(
    () => import("../dictionaries/pages/compare-serverbuddy.vi.json").then((m) => m.default),
    () => import("../dictionaries/pages/compare-serverbuddy.en.json").then((m) => m.default),
  ),
  "compare-server-explorer": page(
    () => import("../dictionaries/pages/compare-server-explorer.vi.json").then((m) => m.default),
    () => import("../dictionaries/pages/compare-server-explorer.en.json").then((m) => m.default),
  ),
  "compare-portainer": page(
    () => import("../dictionaries/pages/compare-portainer.vi.json").then((m) => m.default),
    () => import("../dictionaries/pages/compare-portainer.en.json").then((m) => m.default),
  ),
  "compare-termius": page(
    () => import("../dictionaries/pages/compare-termius.vi.json").then((m) => m.default),
    () => import("../dictionaries/pages/compare-termius.en.json").then((m) => m.default),
  ),
  "release-notes": page(
    () => import("../dictionaries/pages/release-notes.vi.json").then((m) => m.default),
    () => import("../dictionaries/pages/release-notes.en.json").then((m) => m.default),
  ),
  features: page(
    () => import("../dictionaries/pages/features.vi.json").then((m) => m.default),
    () => import("../dictionaries/pages/features.en.json").then((m) => m.default),
  ),
  download: page(
    () => import("../dictionaries/pages/download.vi.json").then((m) => m.default),
    () => import("../dictionaries/pages/download.en.json").then((m) => m.default),
  ),
  technology: page(
    () => import("../dictionaries/pages/technology.vi.json").then((m) => m.default),
    () => import("../dictionaries/pages/technology.en.json").then((m) => m.default),
  ),
  insights: page(
    () => import("../dictionaries/pages/insights.vi.json").then((m) => m.default),
    () => import("../dictionaries/pages/insights.en.json").then((m) => m.default),
  ),
  solutions: page(
    () => import("../dictionaries/pages/solutions.vi.json").then((m) => m.default),
    () => import("../dictionaries/pages/solutions.en.json").then((m) => m.default),
  ),
  about: page(
    () => import("../dictionaries/pages/about.vi.json").then((m) => m.default),
    () => import("../dictionaries/pages/about.en.json").then((m) => m.default),
  ),
  guides: page(
    () => import("../dictionaries/pages/guides.vi.json").then((m) => m.default),
    () => import("../dictionaries/pages/guides.en.json").then((m) => m.default),
  ),
};

export type PageCopyId = keyof typeof loaders;

export type PageCopy<P extends PageCopyId> = Awaited<ReturnType<(typeof loaders)[P]["vi"]>>;

// The same map, typed per key so indexing it with a generic id keeps the
// link between the id and its copy type.
const pageCopies: { [P in PageCopyId]: Record<Locale, Loader<PageCopy<P>>> } = loaders;

export function getPageCopy<P extends PageCopyId>(
  locale: Locale,
  id: P,
): Promise<PageCopy<P>> {
  return pageCopies[id][locale]();
}

// Copy of one task guide: src/dictionaries/pages/guides/<slug>.<locale>.json,
// one pair of files per guide so each can be written and reviewed on its own.
// getGuideCopy indexes this map with every slug in lib/site-nav, so a guide
// without copy fails to typecheck; the shape each guide must have is checked
// where it is rendered.
const guideLoaders = {
  "restart-docker-compose-service": page(
    () => import("../dictionaries/pages/guides/restart-docker-compose-service.vi.json").then((m) => m.default),
    () => import("../dictionaries/pages/guides/restart-docker-compose-service.en.json").then((m) => m.default),
  ),
  "update-docker-compose-image": page(
    () => import("../dictionaries/pages/guides/update-docker-compose-image.vi.json").then((m) => m.default),
    () => import("../dictionaries/pages/guides/update-docker-compose-image.en.json").then((m) => m.default),
  ),
  "free-disk-space-docker": page(
    () => import("../dictionaries/pages/guides/free-disk-space-docker.vi.json").then((m) => m.default),
    () => import("../dictionaries/pages/guides/free-disk-space-docker.en.json").then((m) => m.default),
  ),
  "view-docker-compose-logs": page(
    () => import("../dictionaries/pages/guides/view-docker-compose-logs.vi.json").then((m) => m.default),
    () => import("../dictionaries/pages/guides/view-docker-compose-logs.en.json").then((m) => m.default),
  ),
  "pm2-logs-across-servers": page(
    () => import("../dictionaries/pages/guides/pm2-logs-across-servers.vi.json").then((m) => m.default),
    () => import("../dictionaries/pages/guides/pm2-logs-across-servers.en.json").then((m) => m.default),
  ),
  "pm2-reload-without-downtime": page(
    () => import("../dictionaries/pages/guides/pm2-reload-without-downtime.vi.json").then((m) => m.default),
    () => import("../dictionaries/pages/guides/pm2-reload-without-downtime.en.json").then((m) => m.default),
  ),
  "systemd-service-failed": page(
    () => import("../dictionaries/pages/guides/systemd-service-failed.vi.json").then((m) => m.default),
    () => import("../dictionaries/pages/guides/systemd-service-failed.en.json").then((m) => m.default),
  ),
  "create-systemd-service": page(
    () => import("../dictionaries/pages/guides/create-systemd-service.vi.json").then((m) => m.default),
    () => import("../dictionaries/pages/guides/create-systemd-service.en.json").then((m) => m.default),
  ),
  "edit-nginx-config-safely": page(
    () => import("../dictionaries/pages/guides/edit-nginx-config-safely.vi.json").then((m) => m.default),
    () => import("../dictionaries/pages/guides/edit-nginx-config-safely.en.json").then((m) => m.default),
  ),
  "edit-env-file-on-server": page(
    () => import("../dictionaries/pages/guides/edit-env-file-on-server.vi.json").then((m) => m.default),
    () => import("../dictionaries/pages/guides/edit-env-file-on-server.en.json").then((m) => m.default),
  ),
  "disable-ssh-password-login": page(
    () => import("../dictionaries/pages/guides/disable-ssh-password-login.vi.json").then((m) => m.default),
    () => import("../dictionaries/pages/guides/disable-ssh-password-login.en.json").then((m) => m.default),
  ),
  "find-ssl-expiry-date": page(
    () => import("../dictionaries/pages/guides/find-ssl-expiry-date.vi.json").then((m) => m.default),
    () => import("../dictionaries/pages/guides/find-ssl-expiry-date.en.json").then((m) => m.default),
  ),
};

export type GuideCopyFile = Awaited<ReturnType<(typeof guideLoaders)[GuideSlug]["vi"]>>;

export function getGuideCopy(locale: Locale, slug: GuideSlug): Promise<GuideCopyFile> {
  return guideLoaders[slug][locale]();
}
