import type { Metadata } from "next";
import { TechnologyPage, technologyMetadata } from "@/components/page/topic-page";
import { hasLocale } from "@/lib/i18n";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/ssh-client-mac">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  return technologyMetadata(lang, "sshClient");
}

export default async function Page({ params }: PageProps<"/[lang]/ssh-client-mac">) {
  const { lang } = await params;
  return TechnologyPage({ lang, topic: "sshClient" });
}
