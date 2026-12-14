import { useEffect, useId, useRef, useState, type ReactNode, type RefObject } from "react";
import { DayPicker } from "react-day-picker";
import type { SiteContent } from "../content/types";
import { dateToIsoLocal, isoToLocalDate, todayInTimeZone } from "../lib/dates";
import { fill, formatLongDate } from "../lib/format";
import { dayPickerLocales } from "../lib/locales";
import { seasonForNight } from "../lib/pricing";
import { siteConfig, type Language } from "../site.config";
import { useBooking } from "./booking/BookingProvider";
import { isArrivalDayDisabled, isDepartureDayDisabled } from "./booking/calendarRules";
import "react-day-picker/style.css";

type OpenPanel = "arrival" | "departure" | "guests" | null;

export function BookingBar({ lang, copy }: { lang: Language; copy: SiteContent["booking"] }) {
  const booking = useBooking();
  const { arrival, departure, guests, setStay, setGuests, requestCalendar, maxGuests, catalog } = booking;
  const [open, setOpen] = useState<OpenPanel>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const guestLabel = fill(guests === 1 ? copy.guestSingular : copy.guestPlural, { count: guests });
  const today = todayInTimeZone(siteConfig.timezone);
  const ranges = catalog?.unavailable ?? [];
  const settings = catalog?.settings;
  const arrivalMin =
    arrival && settings ? (seasonForNight(arrival, catalog?.seasons ?? [])?.minNights ?? settings.minNights) : (settings?.minNights ?? null);

  useEffect(() => {
    if (!open) return;
    panelRef.current?.focus({ preventScroll: true });
    function onPointer(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(null);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(null);
    }
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function chooseArrival(date: Date | undefined) {
    if (!date) {
      setStay(null, departure);
      return;
    }
    const nextArrival = dateToIsoLocal(date);
    const nextMin = settings
      ? (seasonForNight(nextArrival, catalog?.seasons ?? [])?.minNights ?? settings.minNights)
      : null;
    const nextDeparture =
      departure && isDepartureDayDisabled(isoToLocalDate(departure), today, ranges, nextArrival, nextMin) ? null : departure;
    setStay(nextArrival, nextDeparture);
    setOpen(null);
  }

  function chooseDeparture(date: Date | undefined) {
    setStay(arrival, date ? dateToIsoLocal(date) : null);
    setOpen(null);
  }

  return (
    <div ref={rootRef} className="relative z-20 mx-auto -mt-16 w-full max-w-5xl px-4 sm:-mt-20">
      <div className="grid grid-cols-2 gap-2 rounded-card bg-white p-3 shadow-bar md:grid-cols-[1fr_1fr_11rem_auto] md:items-center md:rounded-pill md:p-2 md:pl-6">
        <Field
          label={copy.arrival}
          value={arrival ? formatLongDate(arrival, lang) : "—"}
          expanded={open === "arrival"}
          onClick={() => setOpen(open === "arrival" ? null : "arrival")}
        >
          {open === "arrival" ? (
            <CalendarPanel
              panelRef={panelRef}
              label={copy.arrival}
              closeLabel={copy.closeCalendar}
              onClose={() => setOpen(null)}
              align="left"
            >
              <DayPicker
                mode="single"
                locale={dayPickerLocales[lang]}
                weekStartsOn={1}
                defaultMonth={arrival ? isoToLocalDate(arrival) : isoToLocalDate(today)}
                selected={arrival ? isoToLocalDate(arrival) : undefined}
                onSelect={chooseArrival}
                disabled={(date) => isArrivalDayDisabled(date, today, ranges, settings?.allowedCheckInIsodays)}
                modifiers={{
                  booked: (date) => isBooked(date, ranges, "booked"),
                  blocked: (date) => isBooked(date, ranges, "blocked"),
                }}
                modifiersClassNames={{ booked: "day-booked", blocked: "day-blocked" }}
              />
            </CalendarPanel>
          ) : null}
        </Field>
        <Field
          label={copy.departure}
          value={departure ? formatLongDate(departure, lang) : "—"}
          expanded={open === "departure"}
          onClick={() => setOpen(open === "departure" ? null : "departure")}
        >
          {open === "departure" ? (
            <CalendarPanel
              panelRef={panelRef}
              label={copy.departure}
              closeLabel={copy.closeCalendar}
              onClose={() => setOpen(null)}
              align="right"
            >
              {arrival ? (
                <p className="mb-2 px-1 text-sm text-ink-soft">
                  {copy.arrival}: <span className="font-semibold text-ink">{formatLongDate(arrival, lang)}</span>
                </p>
              ) : null}
              <DayPicker
                mode="single"
                locale={dayPickerLocales[lang]}
                weekStartsOn={1}
                defaultMonth={isoToLocalDate(departure ?? arrival ?? today)}
                selected={departure ? isoToLocalDate(departure) : undefined}
                onSelect={chooseDeparture}
                disabled={(date) => isDepartureDayDisabled(date, today, ranges, arrival, arrivalMin)}
                modifiers={{
                  arrival: (date) => Boolean(arrival) && dateToIsoLocal(date) === arrival,
                  booked: (date) => isBooked(date, ranges, "booked"),
                  blocked: (date) => isBooked(date, ranges, "blocked"),
                }}
                modifiersClassNames={{ arrival: "day-arrival", booked: "day-booked", blocked: "day-blocked" }}
              />
            </CalendarPanel>
          ) : null}
        </Field>
        <Field
          label={copy.guests}
          value={guestLabel}
          expanded={open === "guests"}
          onClick={() => setOpen(open === "guests" ? null : "guests")}
        >
          {open === "guests" ? (
            <div
              ref={panelRef}
              role="dialog"
              aria-label={copy.guests}
              tabIndex={-1}
              className="absolute bottom-full z-30 mb-2 w-56 rounded-card bg-white p-3 shadow-bar outline-none left-0 md:left-auto md:right-0"
            >
              <div className="flex items-center justify-between gap-3">
                <Stepper
                  label={copy.decreaseGuests}
                  disabled={guests <= 1}
                  onClick={() => setGuests(Math.max(1, guests - 1))}
                >
                  −
                </Stepper>
                <span className="text-sm font-semibold">{guestLabel}</span>
                <Stepper
                  label={copy.increaseGuests}
                  disabled={guests >= maxGuests}
                  onClick={() => setGuests(Math.min(maxGuests, guests + 1))}
                >
                  +
                </Stepper>
              </div>
              <ul className="mt-3 grid gap-1">
                {Array.from({ length: maxGuests }, (_, index) => index + 1).map((count) => {
                  const label = fill(count === 1 ? copy.guestSingular : copy.guestPlural, { count });
                  const selected = count === guests;
                  return (
                    <li key={count}>
                      <button
                        type="button"
                        aria-current={selected ? "true" : undefined}
                        className={`w-full rounded-control px-3 py-2 text-left text-sm ${selected ? "bg-sand font-semibold text-ink" : "hover:bg-sand"}`}
                        onClick={() => {
                          setGuests(count);
                          setOpen(null);
                        }}
                      >
                        {label}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : null}
        </Field>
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
      </div>
    </div>
  );
}

function isBooked(date: Date, ranges: { startDate: string; endDate: string; status: string }[], status: string) {
  const iso = dateToIsoLocal(date);
  return ranges.some((range) => range.status === status && range.startDate <= iso && iso < range.endDate);
}

function Field({
  label,
  value,
  expanded,
  onClick,
  children,
}: {
  label: string;
  value: string;
  expanded: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  const panelId = useId();
  return (
    <div className={`relative ${expanded ? "z-30" : ""}`}>
      <button
        type="button"
        aria-expanded={expanded}
        aria-controls={panelId}
        className={`w-full rounded-control px-3 py-2 text-left hover:bg-sand ${expanded ? "bg-sand" : ""}`}
        onClick={onClick}
      >
        <span className="text-eyebrow block text-[0.65rem] text-ink-soft">{label}</span>
        <span className="mt-0.5 block text-sm font-semibold text-ink">{value}</span>
      </button>
      <div id={panelId}>{children}</div>
    </div>
  );
}

function CalendarPanel({
  panelRef,
  label,
  closeLabel,
  onClose,
  align,
  children,
}: {
  panelRef: RefObject<HTMLDivElement | null>;
  label: string;
  closeLabel: string;
  onClose: () => void;
  align: "left" | "right";
  children: ReactNode;
}) {
  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-label={label}
      tabIndex={-1}
      className={`booking-calendar booking-popover absolute bottom-full z-30 mb-2 w-max max-w-[calc(100vw-2rem)] rounded-card bg-white p-3 shadow-bar outline-none ${align === "right" ? "right-0" : "left-0"}`}
    >
      <div className="mb-1 flex justify-end">
        <button type="button" className="text-sm text-turquoise-ink underline" onClick={onClose}>
          {closeLabel}
        </button>
      </div>
      {children}
    </div>
  );
}

function Stepper({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  children: string;
}) {
  return (
    <button
      type="button"
      className="h-11 w-11 rounded-full bg-sand text-lg disabled:opacity-40"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </button>
  );
}
