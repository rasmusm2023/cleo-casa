import type { SiteContent } from "../content/types";
import { Picture } from "./Picture";
import { Reveal } from "./Reveal";

export function Spaces({ spaces }: { spaces: SiteContent["spaces"] }) {
  return (
    <section className="bg-sand py-20 md:py-28">
      <Reveal className="mx-auto max-w-6xl px-5 md:px-8">
        <p className="text-eyebrow text-turquoise-ink">{spaces.eyebrow}</p>
        <h2 className="text-section mt-3 font-bold">{spaces.title}</h2>
        <ul className="mt-10 grid gap-6 md:grid-cols-2">
          {spaces.items.map((item) => (
            <li key={item.image} className="overflow-hidden rounded-card bg-white shadow-card">
              <Picture name={item.image} alt={item.alt} sizes="(min-width: 768px) 40vw, 100vw" className="aspect-[16/10]" />
              <div className="p-6">
                <h3 className="text-card font-semibold">{item.title}</h3>
                <p className="mt-2 text-ink-soft">{item.body}</p>
              </div>
            </li>
          ))}
        </ul>
      </Reveal>
    </section>
  );
}
