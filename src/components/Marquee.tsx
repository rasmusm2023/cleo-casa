import { WaveIcon } from "./WaveIcon";

export function Marquee({ items, label }: { items: string[]; label: string }) {
  const row = items.map((item, index) => (
    <span key={`${item}-${index}`} className="flex items-center gap-6 px-3">
      <span className={index % 2 === 0 ? "text-lg font-semibold" : "font-serif text-2xl italic"}>{item}</span>
      <WaveIcon className="h-3 w-5 text-turquoise" />
    </span>
  ));

  return (
    <section className="marquee overflow-hidden border-y border-line bg-sand-deep py-5" aria-label={label}>
      <p className="sr-only">{items.join(", ")}</p>
      <div className="marquee-track" aria-hidden>
        <div className="flex items-center">{row}</div>
        <div className="marquee-copy flex items-center">{row}</div>
      </div>
    </section>
  );
}
