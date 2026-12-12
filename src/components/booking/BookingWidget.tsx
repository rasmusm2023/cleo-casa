import { useEffect, useMemo, useState } from "react";
import { DayPicker } from "react-day-picker";
import { getContent, languageMeta } from "../../content";
import type { SiteContent } from "../../content/types";
import { isNightUnavailable } from "../../lib/availability";
import { bookingRequestSchema } from "../../lib/bookingSchema";
import { dateToIsoLocal, eachNight, isoToLocalDate, isoWeekday, todayInTimeZone } from "../../lib/dates";
import { fill, formatMoney } from "../../lib/format";
import { dayPickerLocales } from "../../lib/locales";
import { groupRates, quoteStay, seasonForNight, type QuoteError } from "../../lib/pricing";
import { siteConfig, type Language } from "../../site.config";
import { useBooking } from "./BookingProvider";
import "react-day-picker/style.css";

const fieldClass =
  "w-full rounded-control border border-line bg-white px-3 py-3 text-base text-ink outline-none";

export function BookingWidget({ lang, content }: { lang: Language; content: SiteContent }) {
  const copy = content.booking;
  const booking = useBooking();
  const [months, setMonths] = useState(1);
  const [step, setStep] = useState<"dates" | "form" | "done">("dates");
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const today = todayInTimeZone(siteConfig.timezone);

  useEffect(() => {
    const media = window.matchMedia("(min-width: 768px)");
    const apply = () => setMonths(media.matches ? 2 : 1);
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, []);

  useEffect(() => {
    if (booking.calendarRequest === 0) return;
    document.getElementById("stay-calendar")?.focus();
  }, [booking.calendarRequest]);

  const ranges = useMemo(() => booking.catalog?.unavailable ?? [], [booking.catalog?.unavailable]);
  const booked = ranges.filter((range) => range.status === "booked");
  const blocked = ranges.filter((range) => range.status === "blocked");
  const settings = booking.catalog?.settings;
  const selectingDeparture = Boolean(booking.arrival && !booking.departure);

  const quote = useMemo(() => {
    if (!settings || !booking.arrival || !booking.departure) return null;
    return quoteStay({
      arrival: booking.arrival,
      departure: booking.departure,
      guests: booking.guests,
      settings,
      seasons: booking.catalog?.seasons ?? [],
      unavailable: ranges,
      today,
    });
  }, [booking.arrival, booking.catalog?.seasons, booking.departure, booking.guests, ranges, settings, today]);

  const arrivalMin =
    booking.arrival && settings
      ? (seasonForNight(booking.arrival, booking.catalog?.seasons ?? [])?.minNights ?? settings.minNights)
      : settings?.minNights;
  const minNights = quote && !quote.ok && quote.minNights ? quote.minNights : arrivalMin;

  function disabled(date: Date) {
    const iso = dateToIsoLocal(date);
    if (iso < today) return true;
    if (!selectingDeparture || !booking.arrival) {
      if (isNightUnavailable(iso, ranges)) return true;
      const allowed = settings?.allowedCheckInIsodays;
      if (allowed && allowed.length > 0 && !allowed.includes(isoWeekday(iso))) return true;
      return false;
    }
    if (iso <= booking.arrival) return true;
    if (eachNight(booking.arrival, iso).some((night) => isNightUnavailable(night, ranges))) return true;
    if (arrivalMin && eachNight(booking.arrival, iso).length < arrivalMin) return true;
    return false;
  }

  function onSelect(range: { from?: Date; to?: Date } | undefined) {
    setError(null);
    setStep("dates");
    if (!range?.from) {
      booking.setStay(null, null);
      return;
    }
    const from = dateToIsoLocal(range.from);
    const to = range.to ? dateToIsoLocal(range.to) : null;
    if (to && to !== from) booking.setStay(from, to);
    else booking.setStay(from, null);
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!booking.arrival || !booking.departure) return;
    const form = new FormData(event.currentTarget);
    const payload = {
      language: lang,
      arrival: booking.arrival,
      departure: booking.departure,
      guests: booking.guests,
      name: String(form.get("name") ?? ""),
      email: String(form.get("email") ?? ""),
      phone: String(form.get("phone") ?? ""),
      message: String(form.get("message") ?? ""),
      rulesAccepted: form.get("rules") === "on",
      privacyAccepted: form.get("privacy") === "on",
      companyWebsite: String(form.get("companyWebsite") ?? ""),
    };
    const parsed = bookingRequestSchema.safeParse(payload);
    if (!parsed.success) {
      setError(copy.errorInvalid);
      return;
    }
    setSending(true);
    setError(null);
    try {
      const response = await fetch("/.netlify/functions/booking-request", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const body = (await response.json()) as { ok?: boolean; error?: QuoteError | "rateLimit" | "invalid" };
      if (!response.ok || !body.ok) {
        setError(messageFor(body.error, copy, quote && !quote.ok ? quote.minNights : undefined));
        return;
      }
      setStep("done");
    } catch {
      setError(copy.errorGeneric);
    } finally {
      setSending(false);
    }
  }

  if (booking.catalogStatus === "loading") {
    return <p className="mt-8 text-ink-soft">{copy.loading}</p>;
  }
  if (booking.catalogStatus === "unavailable" || !settings) {
    return (
      <div className="mt-8 rounded-card bg-white p-6 shadow-card">
        <h3 className="text-card font-semibold">{copy.unavailableTitle}</h3>
        <p className="mt-2 text-ink-soft">{copy.unavailableBody}</p>
        <a className="mt-4 inline-block text-turquoise-ink underline" href={`mailto:${siteConfig.contactEmail}`}>
          {siteConfig.contactEmail}
        </a>
      </div>
    );
  }

  const checkInDays =
    settings.allowedCheckInIsodays && settings.allowedCheckInIsodays.length > 0
      ? fill(copy.checkInDaysNote, {
          days: new Intl.ListFormat(languageMeta(lang).intl, { type: "conjunction" }).format(
            settings.allowedCheckInIsodays.map((day) => weekdayName(day, lang)),
          ),
        })
      : null;

  return (
    <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,1.4fr)_minmax(18rem,0.8fr)]">
      <div id="stay-calendar" tabIndex={-1} className="booking-calendar rounded-card bg-white p-4 shadow-card outline-none">
        <DayPicker
          mode="range"
          locale={dayPickerLocales[lang]}
          weekStartsOn={1}
          numberOfMonths={months}
          selected={{
            from: booking.arrival ? isoToLocalDate(booking.arrival) : undefined,
            to: booking.departure ? isoToLocalDate(booking.departure) : undefined,
          }}
          onSelect={onSelect}
          disabled={disabled}
          modifiers={{
            booked: (date) => isNightUnavailable(dateToIsoLocal(date), booked),
            blocked: (date) => isNightUnavailable(dateToIsoLocal(date), blocked),
          }}
          modifiersClassNames={{ booked: "day-booked", blocked: "day-blocked" }}
        />
        <ul className="mt-4 flex flex-wrap gap-4 text-sm text-ink-soft">
          <li className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-sea/30" />
            {copy.legendBooked}
          </li>
          <li className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-terracotta/40" />
            {copy.legendBlocked}
          </li>
        </ul>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-ink-soft">
            {copy.minStayNote.replace("{{count}}", String(minNights ?? settings.minNights))}
            {checkInDays ? ` · ${checkInDays}` : ""}
          </p>
          <button type="button" className="text-sm text-turquoise-ink underline" onClick={() => booking.setStay(null, null)}>
            {copy.clear}
          </button>
        </div>
        <div className="mt-4 flex items-center justify-between rounded-control bg-sand px-3 py-2">
          <span className="text-sm font-semibold">{copy.guests}</span>
          <span className="flex items-center gap-3">
            <button type="button" className="h-11 w-11 rounded-full bg-white text-lg" aria-label={copy.decreaseGuests} onClick={() => booking.setGuests(Math.max(1, booking.guests - 1))}>
              −
            </button>
            <span className="min-w-6 text-center font-semibold">{booking.guests}</span>
            <button type="button" className="h-11 w-11 rounded-full bg-white text-lg" aria-label={copy.increaseGuests} disabled={booking.guests >= booking.maxGuests} onClick={() => booking.setGuests(Math.min(booking.maxGuests, booking.guests + 1))}>
              +
            </button>
          </span>
        </div>
      </div>
      <div className="rounded-card bg-white p-6 shadow-card">
        {step === "done" ? (
          <div role="status">
            <h3 className="text-card font-semibold">{copy.successTitle}</h3>
            <p className="mt-3 text-ink-soft">{fill(copy.successBody, { hours: settings.responseHours })}</p>
          </div>
        ) : (
          <>
            <Price quote={quote} copy={copy} lang={lang} />
            {quote?.ok && step === "dates" ? (
              <button type="button" className="mt-6 w-full rounded-pill bg-sea py-3 font-semibold text-white" onClick={() => setStep("form")}>
                {copy.continue}
              </button>
            ) : null}
            {step === "form" && quote?.ok ? (
              <form className="mt-6 grid gap-3" onSubmit={onSubmit}>
                <label className="grid gap-1 text-sm">
                  {copy.name}
                  <input className={fieldClass} name="name" autoComplete="name" required />
                </label>
                <label className="grid gap-1 text-sm">
                  {copy.email}
                  <input className={fieldClass} name="email" type="email" autoComplete="email" required />
                </label>
                <label className="grid gap-1 text-sm">
                  {copy.phone}
                  <input className={fieldClass} name="phone" type="tel" autoComplete="tel" required />
                </label>
                <label className="grid gap-1 text-sm">
                  {copy.message}
                  <textarea className={fieldClass} name="message" rows={4} placeholder={copy.messageHint} />
                </label>
                <label className="flex items-start gap-2 text-sm">
                  <input type="checkbox" name="rules" className="mt-1" required />
                  {copy.rulesConsent}
                </label>
                <label className="flex items-start gap-2 text-sm">
                  <input type="checkbox" name="privacy" className="mt-1" required />
                  <span>
                    {copy.privacyConsent}{" "}
                    <a className="text-turquoise-ink underline" href={`/${lang}/privacy`}>
                      {getContent(lang).privacy.title}
                    </a>
                  </span>
                </label>
                <label className="hp-field" aria-hidden="true">
                  Company
                  <input name="companyWebsite" tabIndex={-1} autoComplete="off" />
                </label>
                {error ? (
                  <p role="alert" className="text-sm text-terracotta">
                    {error}
                  </p>
                ) : null}
                <button type="submit" className="rounded-pill bg-sea py-3 font-semibold text-white disabled:opacity-60" disabled={sending}>
                  {sending ? copy.sending : copy.submit}
                </button>
                <button type="button" className="text-sm text-turquoise-ink underline" onClick={() => setStep("dates")}>
                  {copy.editDates}
                </button>
              </form>
            ) : null}
            {quote && !quote.ok ? (
              <p role="alert" className="mt-4 text-sm text-terracotta">
                {messageFor(quote.error, copy, quote.minNights)}
              </p>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}

function Price({
  quote,
  copy,
  lang,
}: {
  quote: ReturnType<typeof quoteStay> | null;
  copy: SiteContent["booking"];
  lang: Language;
}) {
  if (!quote || !quote.ok) return <p className="text-ink-soft">{copy.selectDates}</p>;
  const groups = groupRates(quote.breakdown);
  return (
    <div>
      <ul className="grid gap-2 text-sm">
        {groups.map((group) => (
          <li key={`${group.rateCents}-${group.nights}`} className="flex justify-between gap-4">
            <span>
              {fill(group.nights === 1 ? copy.nightLine : copy.nightsLine, {
                count: group.nights,
                price: formatMoney(group.rateCents, lang),
              })}
            </span>
            <span>{formatMoney(group.nights * group.rateCents, lang)}</span>
          </li>
        ))}
        {quote.cleaningFeeCents > 0 ? (
          <li className="flex justify-between gap-4">
            <span>{copy.cleaning}</span>
            <span>{formatMoney(quote.cleaningFeeCents, lang)}</span>
          </li>
        ) : null}
        {quote.extraGuestFeeCents > 0 ? (
          <li className="flex justify-between gap-4">
            <span>{copy.extraGuests}</span>
            <span>{formatMoney(quote.extraGuestFeeCents, lang)}</span>
          </li>
        ) : null}
        {quote.discountCents > 0 ? (
          <li className="flex justify-between gap-4">
            <span>{copy.weeklyDiscount}</span>
            <span>−{formatMoney(quote.discountCents, lang)}</span>
          </li>
        ) : null}
      </ul>
      <p className="mt-4 flex justify-between border-t border-line pt-4 text-lg font-semibold">
        <span>{copy.total}</span>
        <span>{formatMoney(quote.totalCents, lang)}</span>
      </p>
    </div>
  );
}

function messageFor(error: QuoteError | "rateLimit" | "invalid" | undefined, copy: SiteContent["booking"], minNights?: number) {
  if (error === "unavailable") return copy.errorUnavailable;
  if (error === "minStay") return fill(copy.errorMinStay, { count: minNights ?? "" });
  if (error === "checkInDay") return copy.errorCheckInDay;
  if (error === "maxGuests") return copy.errorMaxGuests;
  if (error === "past") return copy.errorPast;
  if (error === "rateLimit") return copy.errorRateLimit;
  if (error === "invalid" || error === "invalidRange") return copy.errorInvalid;
  return copy.errorGeneric;
}

function weekdayName(isoDay: number, lang: Language) {
  const date = new Date(Date.UTC(2026, 0, 4 + isoDay));
  return new Intl.DateTimeFormat(languageMeta(lang).intl, { weekday: "short", timeZone: "UTC" }).format(date);
}
