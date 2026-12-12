import { Star } from "lucide-react";
import type { SiteContent } from "../content/types";
import { Picture } from "./Picture";
import { WaveIcon } from "./WaveIcon";

export function Hero({ hero }: { hero: SiteContent["hero"] }) {
  return (
    <section className="relative min-h-[100svh] overflow-hidden text-white">
      <Picture name="hero" alt={hero.imageAlt} sizes="100vw" priority fill />
      <div className="absolute inset-0 bg-gradient-to-b from-sea-deep/30 via-transparent to-sea-deep/60" />
      <div className="relative mx-auto flex min-h-[100svh] max-w-6xl flex-col justify-end px-5 pb-36 pt-28 md:px-8 md:pb-40">
        <p className="text-eyebrow flex items-center gap-2 text-white/90">
          <WaveIcon />
          {hero.eyebrow}
        </p>
        <h1 className="text-display mt-4 max-w-4xl font-bold">
          {hero.titleLead} <span className="font-serif font-normal italic">{hero.titleEmphasis}</span>
        </h1>
        <p className="mt-5 max-w-xl text-lg text-white/90">{hero.intro}</p>
        <p className="mt-6 inline-flex w-fit items-center gap-2 rounded-pill bg-white/15 px-3 py-1.5 text-sm backdrop-blur-sm">
          <span className="flex" aria-hidden>
            {Array.from({ length: 5 }, (_, index) => (
              <Star key={index} className="h-3.5 w-3.5 fill-terracotta text-terracotta" />
            ))}
          </span>
          <span>
            {hero.ratingValue} <span className="text-white/80">{hero.ratingLabel}</span>
          </span>
        </p>
      </div>
    </section>
  );
}
