import { useEffect, useState, type ComponentType } from "react";
import type { SiteContent } from "../content/types";
import { siteConfig } from "../site.config";
import { Reveal } from "./Reveal";

type MapProps = { label: string };

export function Area({ area }: { area: SiteContent["area"] }) {
  const [MapView, setMapView] = useState<ComponentType<MapProps> | null>(null);

  useEffect(() => {
    let cancelled = false;
    void import("./AreaMap").then((module) => {
      if (!cancelled) setMapView(() => module.AreaMap);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section id={siteConfig.anchors.area} className="scroll-mt-24 py-20 text-white md:py-28" style={{ background: "radial-gradient(ellipse at top, var(--sea-glow), var(--sea) 58%)" }}>
      <Reveal className="mx-auto grid max-w-6xl gap-12 px-5 md:px-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-start">
        <div>
          <p className="text-eyebrow text-white/75">{area.eyebrow}</p>
          <h2 className="text-section mt-3 font-bold">{area.title}</h2>
          <p className="mt-5 max-w-xl text-white/85">{area.body}</p>
          <p className="mt-4 max-w-xl text-sm font-semibold text-white">{area.address}</p>
          <ul className="mt-8 grid gap-5">
            {area.highlights.map((item) => (
              <li key={item.title} className="border-t border-white/20 pt-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-semibold">{item.title}</h3>
                  <p className="text-sm text-white/75">{item.time}</p>
                </div>
                <p className="mt-1 text-white/85">{item.body}</p>
              </li>
            ))}
          </ul>
        </div>
        <div className="h-80 overflow-hidden rounded-image shadow-card lg:h-full lg:min-h-96">
          {MapView ? <MapView label={area.mapLabel} /> : <div className="h-full bg-sea-deep" aria-label={area.mapLabel} />}
        </div>
      </Reveal>
    </section>
  );
}
