import { ChevronDown } from "lucide-react";
import { useLocation } from "react-router";
import { isLanguage } from "../content";
import { siteConfig, type Language } from "../site.config";

export function localizedPath(pathname: string, next: Language): string {
  const [path, hash = ""] = pathname.split("#");
  const parts = (path ?? "/").split("/");
  if (isLanguage(parts[1])) parts[1] = next;
  else parts.splice(1, 0, next);
  const nextPath = parts.join("/") || `/${next}`;
  return hash ? `${nextPath}#${hash}` : nextPath;
}

export function LanguageMenu({ lang, solid = true }: { lang: Language; solid?: boolean }) {
  const { pathname, hash } = useLocation();
  const current = siteConfig.languages.find((language) => language.code === lang);

  return (
    <details className="relative">
      <summary
        className={`flex cursor-pointer items-center gap-1 rounded-pill bg-white px-3 py-1.5 text-sm font-semibold text-ink ${solid ? "border border-line" : "border border-transparent"}`}
      >
        {current?.short}
        <ChevronDown aria-hidden className="h-3.5 w-3.5" />
      </summary>
      <ul className="absolute right-0 z-50 mt-2 min-w-36 rounded-card bg-white p-1.5 shadow-card">
        {siteConfig.languages.map((language) => (
          <li key={language.code}>
            <a
              href={localizedPath(`${pathname}${hash}`, language.code)}
              hrefLang={language.code}
              lang={language.code}
              aria-current={language.code === lang ? "true" : undefined}
              className="block rounded-control px-3 py-2 text-sm hover:bg-sand"
            >
              {language.label}
            </a>
          </li>
        ))}
      </ul>
    </details>
  );
}
