import { useEffect } from "react";
import { getContent } from "../content";
import { siteConfig } from "../site.config";

export function NotFoundPage() {
  const content = getContent(siteConfig.defaultLanguage);
  useEffect(() => {
    document.title = siteConfig.name;
  }, []);
  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center px-5 py-24">
      <p className="text-eyebrow text-turquoise-ink">{siteConfig.name}</p>
      <h1 className="text-section mt-3 font-bold">{content.notFound.title}</h1>
      <p className="mt-4 text-ink-soft">{content.notFound.body}</p>
      <ul className="mt-8 flex flex-wrap gap-3">
        {siteConfig.languages.map((language) => (
          <li key={language.code}>
            <a href={`/${language.code}`} className="rounded-pill bg-sea px-4 py-2 text-sm font-semibold text-white">
              {content.notFound.home} · {language.short}
            </a>
          </li>
        ))}
      </ul>
    </main>
  );
}
