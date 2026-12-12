import { stayHitsUnavailable } from "./availability";
import { eachNight, isValidDate, isoWeekday, nightsBetween } from "./dates";
import type { NightRate, Season, Settings, UnavailableRange } from "./models";

export type QuoteError = "invalidRange" | "past" | "maxGuests" | "unavailable" | "checkInDay" | "minStay";

export type Quote =
  | {
      ok: true;
      nights: number;
      guests: number;
      breakdown: NightRate[];
      accommodationCents: number;
      cleaningFeeCents: number;
      extraGuestFeeCents: number;
      discountCents: number;
      totalCents: number;
      minNights: number;
    }
  | { ok: false; error: QuoteError; minNights?: number };

export function seasonForNight(iso: string, seasons: Season[]): Season | null {
  return seasons.find((season) => season.startDate <= iso && iso <= season.endDate) ?? null;
}

export function quoteStay(input: {
  arrival: string;
  departure: string;
  guests: number;
  settings: Settings;
  seasons: Season[];
  unavailable: UnavailableRange[];
  today?: string;
}): Quote {
  const { arrival, departure, guests, settings, seasons, unavailable, today } = input;
  if (!isValidDate(arrival) || !isValidDate(departure) || arrival >= departure) {
    return { ok: false, error: "invalidRange" };
  }
  if (today && arrival < today) return { ok: false, error: "past" };
  if (!Number.isInteger(guests) || guests < 1 || guests > settings.maxGuests) {
    return { ok: false, error: "maxGuests" };
  }
  if (stayHitsUnavailable(arrival, departure, unavailable)) {
    return { ok: false, error: "unavailable" };
  }

  const arrivalSeason = seasonForNight(arrival, seasons);
  const allowed = settings.allowedCheckInIsodays;
  if (allowed && allowed.length > 0 && !allowed.includes(isoWeekday(arrival))) {
    return { ok: false, error: "checkInDay" };
  }

  const minNights = arrivalSeason?.minNights ?? settings.minNights;
  const nights = nightsBetween(arrival, departure);
  if (nights < minNights) return { ok: false, error: "minStay", minNights };

  const breakdown = eachNight(arrival, departure).map((date) => {
    const season = seasonForNight(date, seasons);
    return {
      date,
      rateCents: season?.nightlyCents ?? settings.baseNightlyCents,
      seasonId: season?.id ?? null,
    };
  });
  const accommodationCents = breakdown.reduce((sum, night) => sum + night.rateCents, 0);
  const extraGuests = Math.max(0, guests - settings.includedGuests);
  const extraGuestFeeCents = extraGuests * settings.extraGuestFeeCents * nights;
  const discountCents =
    nights >= settings.weeklyDiscountMinNights
      ? Math.round((accommodationCents * settings.weeklyDiscountPercent) / 100)
      : 0;
  const cleaningFeeCents = settings.cleaningFeeCents;
  const totalCents = accommodationCents + cleaningFeeCents + extraGuestFeeCents - discountCents;

  return {
    ok: true,
    nights,
    guests,
    breakdown,
    accommodationCents,
    cleaningFeeCents,
    extraGuestFeeCents,
    discountCents,
    totalCents,
    minNights,
  };
}

export function groupRates(breakdown: NightRate[]): { nights: number; rateCents: number }[] {
  const groups: { nights: number; rateCents: number }[] = [];
  for (const night of breakdown) {
    const last = groups.at(-1);
    if (last && last.rateCents === night.rateCents) last.nights += 1;
    else groups.push({ nights: 1, rateCents: night.rateCents });
  }
  return groups;
}
