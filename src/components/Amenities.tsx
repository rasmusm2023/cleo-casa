import type { SiteContent } from "../content/types";
import { Icon } from "./icons";
import { Reveal } from "./Reveal";

export function Amenities({ amenities }: { amenities: SiteContent["amenities"] }) {
  return (
    <section className="bg-sand-deep py-20 md:py-28">
      <Reveal className="mx-auto max-w-6xl px-5 md:px-8">
        <p className="text-eyebrow text-turquoise-ink">{amenities.eyebrow}</p>
        <h2 className="text-section mt-3 font-bold">{amenities.title}</h2>
        <div className="mt-10 grid gap-10 md:grid-cols-3">
          {amenities.groups.map((group) => (
            <div key={group.title}>
              <h3 className="font-semibold">{group.title}</h3>
              <ul className="mt-4 grid gap-3">
                {group.items.map((item) => (
                  <li key={item.label} className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-turquoise-ink">
                      <Icon name={item.icon} className="h-5 w-5" />
                    </span>
                    {item.label}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Reveal>
    </section>
  );
}
