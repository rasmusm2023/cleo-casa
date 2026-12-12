import { describe, expect, it } from "vitest";
import { isNightUnavailable, rangesOverlap, stayHitsUnavailable } from "./availability";
import { seedSettings, type Season, type UnavailableRange } from "./models";
import { quoteStay } from "./pricing";

const summer: Season = {
  id: "summer",
  name: "Summer",
  startDate: "2026-06-15",
  endDate: "2026-09-15",
  nightlyCents: 17500,
  minNights: 7,
};

const booked: UnavailableRange = { startDate: "2026-08-01", endDate: "2026-08-08", status: "booked" };

describe("quoteStay", () => {
  it("applies the seasonal rate, extra guests, cleaning, and a weekly discount on accommodation only", () => {
    const quote = quoteStay({
      arrival: "2026-07-01",
      departure: "2026-07-08",
      guests: 4,
      today: "2026-01-01",
      settings: seedSettings,
      seasons: [summer],
      unavailable: [],
    });
    expect(quote.ok).toBe(true);
    if (!quote.ok) return;
    expect(quote.accommodationCents).toBe(17500 * 7);
    expect(quote.discountCents).toBe(Math.round(17500 * 7 * 0.1));
    expect(quote.extraGuestFeeCents).toBe(2000 * 2 * 7);
    expect(quote.cleaningFeeCents).toBe(8000);
    expect(quote.totalCents).toBe(
      quote.accommodationCents + quote.cleaningFeeCents + quote.extraGuestFeeCents - quote.discountCents,
    );
  });

  it("splits nights across the season boundary and skips the weekly discount under 7 nights", () => {
    const quote = quoteStay({
      arrival: "2026-06-13",
      departure: "2026-06-17",
      guests: 2,
      today: "2026-01-01",
      settings: seedSettings,
      seasons: [summer],
      unavailable: [],
    });
    expect(quote.ok).toBe(true);
    if (!quote.ok) return;
    expect(quote.accommodationCents).toBe(12000 * 2 + 17500 * 2);
    expect(quote.discountCents).toBe(0);
    expect(quote.extraGuestFeeCents).toBe(0);
  });

  it("uses the arrival season minimum stay", () => {
    const quote = quoteStay({
      arrival: "2026-07-01",
      departure: "2026-07-04",
      guests: 2,
      today: "2026-01-01",
      settings: seedSettings,
      seasons: [summer],
      unavailable: [],
    });
    expect(quote).toMatchObject({ ok: false, error: "minStay", minNights: 7 });
  });

  it("rejects a stay that includes a booked night but allows checkout on the block start", () => {
    const overlap = quoteStay({
      arrival: "2026-07-30",
      departure: "2026-08-02",
      guests: 2,
      today: "2026-01-01",
      settings: seedSettings,
      seasons: [],
      unavailable: [booked],
    });
    expect(overlap).toMatchObject({ ok: false, error: "unavailable" });

    const turnover = quoteStay({
      arrival: "2026-08-08",
      departure: "2026-08-11",
      guests: 2,
      today: "2026-01-01",
      settings: seedSettings,
      seasons: [],
      unavailable: [booked],
    });
    expect(turnover.ok).toBe(true);
  });

  it("enforces allowed check-in weekdays and the guest cap", () => {
    const weekday = quoteStay({
      arrival: "2026-07-01",
      departure: "2026-07-08",
      guests: 2,
      today: "2026-01-01",
      settings: { ...seedSettings, allowedCheckInIsodays: [6] },
      seasons: [],
      unavailable: [],
    });
    expect(weekday).toMatchObject({ ok: false, error: "checkInDay" });
    const guests = quoteStay({
      arrival: "2026-04-06",
      departure: "2026-04-10",
      guests: 5,
      today: "2026-01-01",
      settings: seedSettings,
      seasons: [],
      unavailable: [],
    });
    expect(guests).toMatchObject({ ok: false, error: "maxGuests" });
  });
});

describe("availability", () => {
  it("treats ranges as half-open", () => {
    expect(isNightUnavailable("2026-08-01", [booked])).toBe(true);
    expect(isNightUnavailable("2026-08-07", [booked])).toBe(true);
    expect(isNightUnavailable("2026-08-08", [booked])).toBe(false);
    expect(stayHitsUnavailable("2026-08-08", "2026-08-10", [booked])).toBe(false);
    expect(rangesOverlap("2026-08-07", "2026-08-09", booked.startDate, booked.endDate)).toBe(true);
    expect(rangesOverlap("2026-08-08", "2026-08-10", booked.startDate, booked.endDate)).toBe(false);
  });
});
