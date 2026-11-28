import type { Metadata } from "next";
import { TechnologyPage, technologyMetadata } from "@/components/page/topic-page";
import { hasLocale } from "@/lib/i18n";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/pm2-gui">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  return technologyMetadata(lang, "pm2Gui");
}

export default async function Page({ params }: PageProps<"/[lang]/pm2-gui">) {
  const { lang } = await params;
  return TechnologyPage({ lang, topic: "pm2Gui" });
}
