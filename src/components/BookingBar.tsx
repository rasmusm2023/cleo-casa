import type { SiteContent } from "../content/types";
import { fill, formatLongDate } from "../lib/format";
import { siteConfig, type Language } from "../site.config";
import { useBooking } from "./booking/BookingProvider";

export function BookingBar({ lang, copy }: { lang: Language; copy: SiteContent["booking"] }) {
  const { arrival, departure, guests, requestCalendar, maxGuests } = useBooking();
  const guestLabel = fill(guests === 1 ? copy.guestSingular : copy.guestPlural, { count: guests });

  return (
    <div className="relative z-20 mx-auto -mt-16 w-full max-w-5xl px-4 sm:-mt-20">
      <form
        className="grid grid-cols-2 gap-2 rounded-card bg-white p-3 shadow-bar md:grid-cols-[1fr_1fr_11rem_auto] md:items-center md:rounded-pill md:p-2 md:pl-6"
        action={`#${siteConfig.anchors.book}`}
      >
        <Field label={copy.arrival} value={arrival ? formatLongDate(arrival, lang) : "—"} />
        <Field label={copy.departure} value={departure ? formatLongDate(departure, lang) : "—"} />
        <Field label={copy.guests} value={guestLabel} />
        <a
          href={`#${siteConfig.anchors.book}`}
          onClick={() => requestCalendar()}
          className="col-span-2 inline-flex items-center justify-center rounded-pill bg-sea px-5 py-3 text-sm font-semibold text-white hover:bg-sea-deep md:col-span-1"
        >
          {copy.checkAvailability}
          <span aria-hidden className="ml-2">
            →
          </span>
        </a>
        <p className="sr-only">
          {copy.guests} {guests} / {maxGuests}
        </p>
      </form>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <a href={`#${siteConfig.anchors.book}`} className="rounded-control px-3 py-2 text-left hover:bg-sand">
      <span className="text-eyebrow block text-[0.65rem] text-ink-soft">{label}</span>
      <span className="mt-0.5 block text-sm font-semibold text-ink">{value}</span>
    </a>
  );
}
