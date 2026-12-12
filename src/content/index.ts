import { siteConfig, type Language } from "../site.config";
import { content as en } from "./en";
import { content as es } from "./es";
import { content as sv } from "./sv";
import type { SiteContent } from "./types";

export const contentCatalog = { en, sv, es } satisfies Record<Language, SiteContent>;

export function getContent(lang: Language): SiteContent {
  return contentCatalog[lang];
}

export function isLanguage(value: string | undefined): value is Language {
  return siteConfig.languages.some((language) => language.code === value);
}

export function languageMeta(lang: Language) {
  const match = siteConfig.languages.find((language) => language.code === lang);
  if (!match) throw new Error(`Unknown language: ${lang}`);
  return match;
}
