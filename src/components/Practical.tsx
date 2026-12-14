import type { SiteContent } from "../content/types";
import { useBooking } from "./booking/BookingProvider";
import { Reveal } from "./Reveal";

export function Practical({ practical, faq }: { practical: SiteContent["practical"]; faq: SiteContent["faq"] }) {
  const { catalog } = useBooking();
  const checkIn = catalog?.settings.checkInTime ?? practical.checkInFallback;
  const checkOut = catalog?.settings.checkOutTime ?? practical.checkOutFallback;

  return (
    <section className="bg-sand py-20 md:py-28">
      <Reveal className="mx-auto max-w-6xl px-5 md:px-8">
        <p className="text-eyebrow text-turquoise-ink">{practical.eyebrow}</p>
        <h2 className="text-section mt-3 font-bold">{practical.title}</h2>
        <div className="mt-10 grid gap-10 md:grid-cols-2">
          <div>
            <h3 className="text-card font-semibold">{practical.rulesTitle}</h3>
            <ul className="mt-4 grid gap-3 text-ink-soft">
              {practical.rules.map((rule) => (
                <li key={rule} className="border-l border-line pl-4">
                  {rule}
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-card bg-white p-6 shadow-card">
            <h3 className="text-card font-semibold">{practical.infoTitle}</h3>
            <dl className="mt-4 grid grid-cols-2 gap-4">
              <div>
                <dt className="text-sm text-ink-soft">{practical.checkIn}</dt>
                <dd className="text-2xl font-semibold">{checkIn}</dd>
              </div>
              <div>
                <dt className="text-sm text-ink-soft">{practical.checkOut}</dt>
                <dd className="text-2xl font-semibold">{checkOut}</dd>
              </div>
            </dl>
            <p className="mt-4 text-sm font-semibold text-ink">{practical.addressNote}</p>
          </div>
        </div>
        <h3 className="text-card mt-14 font-semibold">{faq.title}</h3>
        <div className="mt-4 divide-y divide-line border-y border-line">
          {faq.items.map((item) => (
            <details key={item.q} className="group py-4">
              <summary className="flex cursor-pointer items-center justify-between gap-4 font-semibold">
                {item.q}
                <span aria-hidden className="text-turquoise-ink group-open:rotate-45">
                  +
                </span>
              </summary>
              <p className="mt-3 max-w-3xl text-ink-soft">{item.a}</p>
            </details>
          ))}
        </div>
      </Reveal>
    </section>
  );
}
