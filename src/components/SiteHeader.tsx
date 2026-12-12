import { Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useLocation } from "react-router";
import type { SiteContent } from "../content/types";
import { canonicalPath } from "../lib/paths";
import { siteConfig, type Language } from "../site.config";
import { LanguageMenu } from "./LanguageMenu";

type Props = {
  lang: Language;
  content: SiteContent;
  overlay: boolean;
};

export function SiteHeader({ lang, content, overlay }: Props) {
  const { pathname } = useLocation();
  const [solid, setSolid] = useState(!overlay);
  const [open, setOpen] = useState(false);
  const onHome = canonicalPath(pathname) === `/${lang}`;
  const bookHref = onHome ? `#${siteConfig.anchors.book}` : `/${lang}#${siteConfig.anchors.book}`;
  const links = [
    [content.nav.flat, siteConfig.anchors.flat],
    [content.nav.gallery, siteConfig.anchors.gallery],
    [content.nav.area, siteConfig.anchors.area],
    [content.nav.book, siteConfig.anchors.book],
  ] as const;

  useEffect(() => {
    if (!overlay) return;
    const onScroll = () => setSolid(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [overlay]);

  const barIsSolid = solid || open || !overlay;
  const tone = barIsSolid ? "text-ink-soft" : "text-white";

  function hrefFor(anchor: string) {
    return onHome ? `#${anchor}` : `/${lang}#${anchor}`;
  }

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 transition-colors duration-300 ${
        barIsSolid ? "border-b border-line bg-white" : "bg-transparent"
      }`}
    >
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded-pill focus:bg-white focus:px-4 focus:py-2 focus:text-ink"
      >
        {content.nav.skip}
      </a>
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 md:px-8">
        <a href={`/${lang}`} className={`text-sm font-semibold tracking-wide ${barIsSolid ? "text-ink" : "text-white"}`}>
          {siteConfig.name}
        </a>
        <nav className="hidden items-center gap-6 md:flex" aria-label={content.nav.menu}>
          {links.map(([label, anchor]) => (
            <a key={anchor} href={hrefFor(anchor)} className={`text-sm ${tone}`}>
              {label}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <LanguageMenu lang={lang} solid={barIsSolid} />
          <a
            href={bookHref}
            className={`inline-flex rounded-pill px-3 py-2 text-sm font-semibold md:px-4 ${
              barIsSolid ? "bg-sea text-white" : "border border-white/70 text-white"
            }`}
          >
            {content.nav.bookCta}
          </a>
          <button
            type="button"
            className={`rounded-full p-2 md:hidden ${barIsSolid ? "text-ink" : "text-white"}`}
            aria-expanded={open}
            aria-label={open ? content.nav.close : content.nav.menu}
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X aria-hidden className="h-5 w-5" /> : <Menu aria-hidden className="h-5 w-5" />}
          </button>
        </div>
      </div>
      {open ? (
        <nav className="border-t border-line bg-white px-5 py-4 md:hidden" aria-label={content.nav.menu}>
          <ul className="grid gap-1">
            {links.map(([label, anchor]) => (
              <li key={anchor}>
                <a
                  href={hrefFor(anchor)}
                  className="block rounded-control px-2 py-3 text-ink"
                  onClick={() => setOpen(false)}
                >
                  {label}
                </a>
              </li>
            ))}
            <li>
              <a href={bookHref} className="mt-2 block rounded-pill bg-sea px-4 py-3 text-center font-semibold text-white" onClick={() => setOpen(false)}>
                {content.nav.bookCta}
              </a>
            </li>
          </ul>
        </nav>
      ) : null}
    </header>
  );
}
