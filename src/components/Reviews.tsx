import type { SiteContent } from "../content/types";
import { siteConfig } from "../site.config";
import { Reveal } from "./Reveal";

export function Reviews({ reviews }: { reviews: SiteContent["reviews"] }) {
  return (
    <section className="bg-sand py-20 md:py-28">
      <Reveal className="mx-auto max-w-6xl px-5 md:px-8">
        <p className="text-eyebrow text-turquoise-ink">{reviews.eyebrow}</p>
        <h2 className="text-section mt-3 font-bold">{reviews.title}</h2>
        <ul className="mt-10 grid gap-5 md:grid-cols-3">
          {reviews.items.map((item) => (
            <li key={item.author} className="rounded-card bg-white p-6 shadow-card">
              <blockquote className="font-serif text-xl italic leading-snug">{item.quote}</blockquote>
              <p className="mt-5 text-sm text-ink-soft">{item.author}</p>
            </li>
          ))}
        </ul>
        <a href={siteConfig.airbnbUrl} target="_blank" rel="noreferrer" className="mt-8 inline-flex rounded-pill bg-sea px-5 py-3 text-sm font-semibold text-white">
          {reviews.airbnbCta}
        </a>
      </Reveal>
    </section>
  );
}
