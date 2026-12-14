import { isNightUnavailable, stayHitsUnavailable } from "../../lib/availability";
import { dateToIsoLocal, eachNight, isoWeekday } from "../../lib/dates";
import type { UnavailableRange } from "../../lib/models";

export function isArrivalDayDisabled(
  date: Date,
  today: string,
  ranges: UnavailableRange[],
  allowedCheckInIsodays: number[] | null | undefined,
): boolean {
  const iso = dateToIsoLocal(date);
  if (iso < today) return true;
  if (isNightUnavailable(iso, ranges)) return true;
  if (allowedCheckInIsodays && allowedCheckInIsodays.length > 0 && !allowedCheckInIsodays.includes(isoWeekday(iso))) {
    return true;
  }
  return false;
}

export function isDepartureDayDisabled(
  date: Date,
  today: string,
  ranges: UnavailableRange[],
  arrival: string | null,
  minNights: number | null,
): boolean {
  const iso = dateToIsoLocal(date);
  if (!arrival) return iso <= today;
  if (iso <= arrival) return true;
  if (stayHitsUnavailable(arrival, iso, ranges)) return true;
  if (minNights && eachNight(arrival, iso).length < minNights) return true;
  return false;
}
