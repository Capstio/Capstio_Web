import type { Metadata } from "next";
import { TechnologyPage, technologyMetadata } from "@/components/page/topic-page";
import { hasLocale } from "@/lib/i18n";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/docker-manager">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  return technologyMetadata(lang, "dockerManager");
}

export default async function Page({ params }: PageProps<"/[lang]/docker-manager">) {
  const { lang } = await params;
  return TechnologyPage({ lang, topic: "dockerManager" });
}
