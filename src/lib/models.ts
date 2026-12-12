export type Settings = {
  baseNightlyCents: number;
  cleaningFeeCents: number;
  extraGuestFeeCents: number;
  includedGuests: number;
  weeklyDiscountPercent: number;
  weeklyDiscountMinNights: number;
  maxGuests: number;
  minNights: number;
  checkInTime: string;
  checkOutTime: string;
  allowedCheckInIsodays: number[] | null;
  responseHours: number;
};

export type Season = {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  nightlyCents: number;
  minNights: number | null;
};

export type UnavailableRange = {
  startDate: string;
  endDate: string;
  status: "booked" | "blocked";
};

export type BlockSource = "admin" | "airbnb" | "request";

export type Block = UnavailableRange & {
  id: string;
  source: BlockSource;
  note: string | null;
  requestId: string | null;
};

export type RequestStatus = "pending" | "accepted" | "declined";

export type NightRate = {
  date: string;
  rateCents: number;
  seasonId: string | null;
};

export type BookingRequest = {
  id: string;
  createdAt: string;
  language: string;
  arrival: string;
  departure: string;
  guests: number;
  nights: number;
  accommodationCents: number;
  cleaningFeeCents: number;
  extraGuestFeeCents: number;
  discountCents: number;
  totalCents: number;
  breakdown: NightRate[];
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  message: string;
  status: RequestStatus;
  decidedAt: string | null;
  guestNotifiedAt: string | null;
};

export type SyncRun = {
  id: string;
  startedAt: string;
  finishedAt: string | null;
  imported: number;
  skipped: number;
  error: string | null;
};

export type Catalog = {
  settings: Settings;
  seasons: Season[];
  unavailable: UnavailableRange[];
};

/** Matches supabase/seed.sql. Used when the database row is not there yet. */
export const seedSettings: Settings = {
  baseNightlyCents: 12000,
  cleaningFeeCents: 8000,
  extraGuestFeeCents: 2000,
  includedGuests: 2,
  weeklyDiscountPercent: 10,
  weeklyDiscountMinNights: 7,
  maxGuests: 4,
  minNights: 3,
  checkInTime: "16:00",
  checkOutTime: "11:00",
  allowedCheckInIsodays: null,
  responseHours: 24,
};
