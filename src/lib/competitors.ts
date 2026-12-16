// Apps Capstio is compared with on /compare and /compare/<competitor>. Names
// and vendor sites are not copy (they are the same in every language), so
// they live here; what each app does and costs is copy, in
// src/dictionaries/pages/compare*.json, and only states what the vendor's own
// site or App Store listing said on the comparison date shown on the page.

export const vendorIds = [
  "termius",
  "nexusShell",
  "serverBuddy",
  "swiftServer",
  "serverDeck",
  "serverExplorer",
  "gantry",
  "portainer",
  "komodo",
  "dockge",
] as const;
export type VendorId = (typeof vendorIds)[number];

export const vendors: Record<VendorId, { name: string; url: string }> = {
  termius: { name: "Termius", url: "https://termius.com" },
  nexusShell: { name: "Nexus Shell", url: "https://nexusshell.app" },
  serverBuddy: { name: "ServerBuddy", url: "https://serverbuddy.app" },
  swiftServer: { name: "SwiftServer", url: "https://swiftserver.app" },
  serverDeck: { name: "ServerDeck", url: "https://serverdeck.app" },
  serverExplorer: { name: "Server Explorer", url: "https://getserverexplorer.app" },
  gantry: { name: "Gantry", url: "https://getgantry.github.io" },
  portainer: { name: "Portainer", url: "https://www.portainer.io" },
  komodo: { name: "Komodo", url: "https://komo.do" },
  dockge: { name: "Dockge", url: "https://dockge.kuma.pet" },
};

// Rows of the native-apps table on /compare, in display order. A row may
// group several apps of one kind (the self-hosted web dashboards); its copy
// is keyed by the row id.
export const nativeAppRows = [
  { id: "termius", vendors: ["termius"] },
  { id: "nexusShell", vendors: ["nexusShell"] },
  { id: "serverBuddy", vendors: ["serverBuddy"] },
  { id: "swiftServer", vendors: ["swiftServer"] },
  { id: "serverDeck", vendors: ["serverDeck"] },
  { id: "serverExplorer", vendors: ["serverExplorer"] },
  { id: "gantry", vendors: ["gantry"] },
  { id: "webDashboards", vendors: ["portainer", "komodo", "dockge"] },
] as const satisfies readonly { id: string; vendors: readonly VendorId[] }[];
export type NativeAppRowId = (typeof nativeAppRows)[number]["id"];

// One page per alternative, at /compare/<slug>, in the order they are listed.
export const competitorSlugs = ["serverbuddy", "server-explorer", "portainer", "termius"] as const;
export type CompetitorSlug = (typeof competitorSlugs)[number];

export const competitorVendor: Record<CompetitorSlug, VendorId> = {
  serverbuddy: "serverBuddy",
  "server-explorer": "serverExplorer",
  portainer: "portainer",
  termius: "termius",
};

export function competitorHref(slug: CompetitorSlug): string {
  return `/compare/${slug}`;
}

export function competitorFromSlug(slug: string): CompetitorSlug | undefined {
  return competitorSlugs.find((known) => known === slug);
}
