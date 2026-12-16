// Navigation structure shared by the header and the footer. Labels live in the
// dictionaries under the same keys.

export const featureKeys = [
  "apps",
  "docker",
  "safeConfig",
  "terminal",
  "recipes",
  "alerts",
  "sshSecurity",
  "tunnels",
  "ai",
  "teams",
] as const;
export type FeatureKey = (typeof featureKeys)[number];

export const featureHref: Record<FeatureKey, string> = {
  apps: "/features/apps",
  docker: "/features/docker",
  safeConfig: "/features/safe-config",
  terminal: "/features/terminal",
  recipes: "/features/recipes",
  alerts: "/features/alerts",
  sshSecurity: "/features/ssh-security",
  tunnels: "/features/tunnels",
  ai: "/features/ai",
  teams: "/features/teams",
};

export const solutionKeys = ["agency", "indie", "startupOps"] as const;
export type SolutionKey = (typeof solutionKeys)[number];

export const solutionHref: Record<SolutionKey, string> = {
  agency: "/solutions/agencies",
  indie: "/solutions/indie-developers",
  startupOps: "/solutions/startup-ops",
};

export const topLinkHref = {
  compare: "/compare",
  insights: "/insights",
  releaseNotes: "/release-notes",
  pricing: "/pricing",
} as const;

// Plain links of the header after the Features and Solutions menus, in order.
// Insights stays out of the header until it has posts (it is in the footer).
export const headerLinkIds = ["compare", "pricing", "releaseNotes"] as const;

// Builds are published as GitHub releases of this repository; the download
// link always opens the newest one.
export const releasesRepo = "Capstio/Capstio_Release";
export const releasesPage = `https://github.com/${releasesRepo}/releases`;
export const downloadHref = `${releasesPage}/latest`;

export const allFeaturesHref = "/features";

export const securityHref = "/security";

export const faqHref = "/faq";

// Task guides: one shell task each, the commands first and then the same task
// in Capstio. The slug is the URL segment under /guides and the name of the
// guide's copy files (src/dictionaries/pages/guides/<slug>.<locale>.json).
export const guidesHref = "/guides";

export const guideSlugs = [
  "restart-docker-compose-service",
  "update-docker-compose-image",
  "free-disk-space-docker",
  "view-docker-compose-logs",
  "pm2-logs-across-servers",
  "pm2-reload-without-downtime",
  "systemd-service-failed",
  "create-systemd-service",
  "edit-nginx-config-safely",
  "edit-env-file-on-server",
  "disable-ssh-password-login",
  "find-ssl-expiry-date",
] as const;
export type GuideSlug = (typeof guideSlugs)[number];

export function guideHref(slug: GuideSlug): string {
  return `${guidesHref}/${slug}`;
}

// The getting-started guide. Download buttons still go straight to the newest
// release (downloadHref); this page explains installing and connecting.
export const downloadGuideHref = "/download";

export const technologyKeys = ["dockerManager", "pm2Gui", "systemdGui", "sshClient"] as const;
export type TechnologyKey = (typeof technologyKeys)[number];

// Technology pages sit at the root, as the site map in the marketing brief
// proposes (/docker-manager, not /technology/docker-manager): they are
// standalone search landing pages, not children of a hub page that exists.
export const technologyHref: Record<TechnologyKey, string> = {
  dockerManager: "/docker-manager",
  pm2Gui: "/pm2-gui",
  systemdGui: "/systemd-gui",
  sshClient: "/ssh-client-mac",
};

// The last path segment, used for a nested page's slug, for example
// "agencies" from "/solutions/agencies".
export function lastSegment(path: string): string {
  return path.slice(path.lastIndexOf("/") + 1);
}

// Real pages the command palette lists under "Pages", in order. Labels come
// from `palette.pages.<id>` in the dictionaries.
export const palettePages = [
  { id: "features", href: allFeaturesHref },
  { id: "pricing", href: topLinkHref.pricing },
  { id: "compare", href: topLinkHref.compare },
  { id: "security", href: securityHref },
  { id: "faq", href: faqHref },
  { id: "releaseNotes", href: topLinkHref.releaseNotes },
  { id: "download", href: downloadGuideHref },
] as const;

// Footer columns. Column titles come from `footer.columns.<id>` and link labels
// from `footer.links.<id>` in the dictionaries.
export type FooterColumn = {
  id: "features" | "technology" | "solutions" | "resources" | "company";
  links: { id: string; href: string }[];
};

export const footerColumns: FooterColumn[] = [
  {
    id: "features",
    links: [
      { id: "allFeatures", href: allFeaturesHref },
      ...featureKeys.map((key) => ({ id: key, href: featureHref[key] })),
    ],
  },
  {
    id: "technology",
    links: technologyKeys.map((key) => ({ id: key, href: technologyHref[key] })),
  },
  {
    id: "solutions",
    links: solutionKeys.map((key) => ({ id: key, href: solutionHref[key] })),
  },
  {
    id: "resources",
    links: [
      { id: "download", href: downloadGuideHref },
      { id: "pricing", href: topLinkHref.pricing },
      { id: "releaseNotes", href: topLinkHref.releaseNotes },
      { id: "compare", href: topLinkHref.compare },
      { id: "faq", href: faqHref },
      { id: "guides", href: guidesHref },
      { id: "insights", href: topLinkHref.insights },
    ],
  },
  {
    id: "company",
    links: [
      { id: "about", href: "/about" },
      { id: "brand", href: "/brand" },
      { id: "security", href: securityHref },
      { id: "privacy", href: "/privacy" },
      { id: "terms", href: "/terms" },
    ],
  },
];
