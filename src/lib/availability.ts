import { eachNight } from "./dates";
import type { UnavailableRange } from "./models";

/** A night is unavailable when it falls in [start, end). Checkout morning is free. */
export function isNightUnavailable(iso: string, ranges: UnavailableRange[]): boolean {
  return ranges.some((range) => range.startDate <= iso && iso < range.endDate);
}

export function stayHitsUnavailable(
  arrival: string,
  departure: string,
  ranges: UnavailableRange[],
): boolean {
  return eachNight(arrival, departure).some((night) => isNightUnavailable(night, ranges));
}

/** Half-open ranges overlap when each starts before the other ends. */
export function rangesOverlap(aStart: string, aEnd: string, bStart: string, bEnd: string): boolean {
  return aStart < bEnd && bStart < aEnd;
}
