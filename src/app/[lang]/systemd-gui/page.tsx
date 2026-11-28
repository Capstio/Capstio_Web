import type { Metadata } from "next";
import { TechnologyPage, technologyMetadata } from "@/components/page/topic-page";
import { hasLocale } from "@/lib/i18n";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/systemd-gui">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  return technologyMetadata(lang, "systemdGui");
}

export default async function Page({ params }: PageProps<"/[lang]/systemd-gui">) {
  const { lang } = await params;
  return TechnologyPage({ lang, topic: "systemdGui" });
}
