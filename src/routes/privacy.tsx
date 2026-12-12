import { useParams } from "react-router";
import { getContent, isLanguage } from "../content";
import { pageMeta } from "../lib/seo";
import { siteConfig } from "../site.config";

export function meta({ params }: { params: { lang?: string } }) {
  if (!isLanguage(params.lang)) return [];
  return pageMeta(params.lang, "/privacy");
}

export default function Privacy() {
  const params = useParams();
  if (!isLanguage(params.lang)) return null;
  const content = getContent(params.lang);
  return (
    <article className="mx-auto max-w-3xl px-5 pb-20 pt-28 md:px-8">
      <p className="text-eyebrow text-turquoise-ink">{siteConfig.name}</p>
      <h1 className="text-section mt-3 font-bold">{content.privacy.title}</h1>
      <p className="mt-5 text-ink-soft">{content.privacy.intro}</p>
      <div className="mt-10 grid gap-8">
        {content.privacy.sections.map((section) => (
          <section key={section.heading}>
            <h2 className="text-card font-semibold">{section.heading}</h2>
            <p className="mt-2 text-ink-soft">{section.body}</p>
          </section>
        ))}
      </div>
    </article>
  );
}
