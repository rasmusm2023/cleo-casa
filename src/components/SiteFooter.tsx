import type { SiteContent } from "../content/types";
import { siteConfig, type Language } from "../site.config";

export function SiteFooter({ lang, content }: { lang: Language; content: SiteContent }) {
  const year = new Date().getFullYear();
  return (
    <footer className="bg-sea-deep text-white">
      <div className="mx-auto grid max-w-6xl gap-8 px-5 py-14 md:grid-cols-[1.4fr_1fr] md:px-8">
        <div>
          <p className="text-lg font-semibold">{siteConfig.name}</p>
          <p className="mt-2 max-w-md text-white/80">{content.footer.tagline}</p>
        </div>
        <div className="grid gap-2 text-sm">
          <a className="underline decoration-white/30 underline-offset-4" href={`mailto:${siteConfig.contactEmail}`}>
            {siteConfig.contactEmail}
          </a>
          <a className="underline decoration-white/30 underline-offset-4" href={siteConfig.instagramUrl} target="_blank" rel="noreferrer">
            Instagram <span className="sr-only">{content.footer.external}</span>
          </a>
          <a className="underline decoration-white/30 underline-offset-4" href={siteConfig.airbnbUrl} target="_blank" rel="noreferrer">
            Airbnb <span className="sr-only">{content.footer.external}</span>
          </a>
        </div>
      </div>
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 border-t border-white/15 px-5 py-5 text-sm text-white/75 md:px-8">
        <p>
          © {year} {siteConfig.name}. {content.footer.rights}
        </p>
        <ul className="flex gap-4">
          {siteConfig.languages.map((language) => (
            <li key={language.code}>
              <a href={`/${language.code}`} hrefLang={language.code} lang={language.code} aria-current={language.code === lang ? "true" : undefined}>
                {language.short}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
