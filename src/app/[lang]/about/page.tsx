import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageSection } from "@/components/page/page-section";
import { PageShell } from "@/components/page/page-shell";
import { getDictionary, getPageCopy } from "@/lib/dictionaries";
import { hasLocale } from "@/lib/i18n";
import { pageMetadata } from "@/lib/seo";

const path = "/about";

// The section whose content is the principle cards; every other section is
// prose only.
const principlesId = "principles";

const card = "flex flex-col gap-2 rounded-lg border border-bento-line bg-bento-card p-4.75 lg:p-5.75";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/about">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const copy = await getPageCopy(lang, "about");
  return pageMetadata(lang, path, { title: copy.meta.title, description: copy.meta.description });
}

export default async function AboutPage({ params }: PageProps<"/[lang]/about">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const [{ footer }, copy] = await Promise.all([getDictionary(lang), getPageCopy(lang, "about")]);

  return (
    <PageShell
      lang={lang}
      trail={[{ name: footer.links.about, path }]}
      title={copy.title}
      intro={copy.intro}
    >
      {copy.sections.map((section) =>
        section.id === principlesId ? (
          <PageSection
            key={section.id}
            id={section.id}
            title={section.title}
            intro={section.intro}
            className="grid gap-4 md:grid-cols-2"
          >
            {copy.principles.map((principle) => (
              <div key={principle.title} className={card}>
                <h3 className="text-[0.9375rem] leading-5 font-semibold text-strong lg:text-base">
                  {principle.title}
                </h3>
                <p className="text-sm leading-[1.3125rem] text-soft">{principle.body}</p>
              </div>
            ))}
          </PageSection>
        ) : (
          <PageSection key={section.id} id={section.id} title={section.title} intro={section.intro}>
            {section.body.length > 0 &&
              section.body.map((paragraph) => (
                <p key={paragraph} className="max-w-200 text-base leading-7 text-soft">
                  {paragraph}
                </p>
              ))}
          </PageSection>
        ),
      )}
    </PageShell>
  );
}
