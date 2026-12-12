import type { SiteContent } from "../content/types";
import { siteConfig } from "../site.config";
import { Icon } from "./icons";
import { Picture } from "./Picture";
import { Reveal } from "./Reveal";
import { WaveIcon } from "./WaveIcon";

export function About({ about }: { about: SiteContent["about"] }) {
  return (
    <section id={siteConfig.anchors.flat} className="scroll-mt-24 bg-sand py-20 md:py-28">
      <Reveal className="mx-auto grid max-w-6xl items-center gap-12 px-5 md:grid-cols-2 md:px-8">
        <div className="relative pb-16">
          <div className="overflow-hidden rounded-image">
            <Picture name="about" alt={about.imageAlt} sizes="(min-width: 768px) 45vw, 100vw" className="aspect-[4/5]" />
          </div>
          <blockquote className="absolute bottom-0 left-6 max-w-xs rounded-card bg-white p-6 shadow-card md:left-10">
            <p className="font-serif text-xl italic leading-snug text-ink">{about.quote}</p>
          </blockquote>
        </div>
        <div>
          <p className="text-eyebrow flex items-center gap-2 text-terracotta">
            <WaveIcon />
            {about.eyebrow}
          </p>
          <h2 className="text-section mt-3 font-bold">{about.title}</h2>
          <p className="mt-5 text-ink-soft">{about.body}</p>
          <dl className="mt-10 grid grid-cols-2 gap-6 sm:grid-cols-3">
            {about.stats.map((stat) => (
              <div key={stat.label} className="border-l border-line pl-4">
                <dt className="flex items-center gap-2 text-sm text-ink-soft">
                  <Icon name={stat.icon} className="h-4 w-4 text-turquoise-ink" />
                  {stat.label}
                </dt>
                <dd className="text-card mt-1 font-semibold">{stat.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </Reveal>
    </section>
  );
}
