import type { Block, BookingRequest, NightRate, Season, Settings, SyncRun, UnavailableRange } from "./models";

export type SettingsRow = {
  base_nightly_cents: number;
  cleaning_fee_cents: number;
  extra_guest_fee_cents: number;
  included_guests: number;
  weekly_discount_percent: number | string;
  weekly_discount_min_nights: number;
  max_guests: number;
  min_nights: number;
  check_in_time: string;
  check_out_time: string;
  allowed_check_in_isodays: number[] | null;
  response_hours: number;
};

export type SeasonRow = {
  id: string;
  name: string;
  start_date: string;
  end_date: string;
  nightly_cents: number;
  min_nights: number | null;
};

export type BlockRow = {
  id: string;
  start_date: string;
  end_date: string;
  status: "booked" | "blocked";
  source: "admin" | "airbnb" | "request";
  note: string | null;
  request_id: string | null;
};

export type RequestRow = {
  id: string;
  created_at: string;
  language: string;
  arrival: string;
  departure: string;
  guests: number;
  nights: number;
  accommodation_cents: number;
  cleaning_fee_cents: number;
  extra_guest_fee_cents: number;
  discount_cents: number;
  total_cents: number;
  breakdown: NightRate[];
  guest_name: string;
  guest_email: string;
  guest_phone: string;
  message: string | null;
  status: "pending" | "accepted" | "declined";
  decided_at: string | null;
  guest_notified_at: string | null;
};

export type SyncRow = {
  id: string;
  started_at: string;
  finished_at: string | null;
  imported: number;
  skipped: number;
  error: string | null;
};

export function mapSettings(row: SettingsRow): Settings {
  return {
    baseNightlyCents: row.base_nightly_cents,
    cleaningFeeCents: row.cleaning_fee_cents,
    extraGuestFeeCents: row.extra_guest_fee_cents,
    includedGuests: row.included_guests,
    weeklyDiscountPercent: Number(row.weekly_discount_percent),
    weeklyDiscountMinNights: row.weekly_discount_min_nights,
    maxGuests: row.max_guests,
    minNights: row.min_nights,
    checkInTime: row.check_in_time,
    checkOutTime: row.check_out_time,
    allowedCheckInIsodays: row.allowed_check_in_isodays,
    responseHours: row.response_hours,
  };
}

export function settingsToRow(settings: Settings) {
  return {
    id: 1,
    base_nightly_cents: settings.baseNightlyCents,
    cleaning_fee_cents: settings.cleaningFeeCents,
    extra_guest_fee_cents: settings.extraGuestFeeCents,
    included_guests: settings.includedGuests,
    weekly_discount_percent: settings.weeklyDiscountPercent,
    weekly_discount_min_nights: settings.weeklyDiscountMinNights,
    max_guests: settings.maxGuests,
    min_nights: settings.minNights,
    check_in_time: settings.checkInTime,
    check_out_time: settings.checkOutTime,
    allowed_check_in_isodays: settings.allowedCheckInIsodays,
    response_hours: settings.responseHours,
  };
}

export function mapSeason(row: SeasonRow): Season {
  return {
    id: row.id,
    name: row.name,
    startDate: row.start_date,
    endDate: row.end_date,
    nightlyCents: row.nightly_cents,
    minNights: row.min_nights,
  };
}

export function mapBlock(row: BlockRow): Block {
  return {
    id: row.id,
    startDate: row.start_date,
    endDate: row.end_date,
    status: row.status,
    source: row.source,
    note: row.note,
    requestId: row.request_id,
  };
}

export function mapRequest(row: RequestRow): BookingRequest {
  return {
    id: row.id,
    createdAt: row.created_at,
    language: row.language,
    arrival: row.arrival,
    departure: row.departure,
    guests: row.guests,
    nights: row.nights,
    accommodationCents: row.accommodation_cents,
    cleaningFeeCents: row.cleaning_fee_cents,
    extraGuestFeeCents: row.extra_guest_fee_cents,
    discountCents: row.discount_cents,
    totalCents: row.total_cents,
    breakdown: row.breakdown ?? [],
    guestName: row.guest_name,
    guestEmail: row.guest_email,
    guestPhone: row.guest_phone,
    message: row.message ?? "",
    status: row.status,
    decidedAt: row.decided_at,
    guestNotifiedAt: row.guest_notified_at,
  };
}

export function mapSync(row: SyncRow): SyncRun {
  return {
    id: row.id,
    startedAt: row.started_at,
    finishedAt: row.finished_at,
    imported: row.imported,
    skipped: row.skipped,
    error: row.error,
  };
}

export function mapUnavailable(row: {
  start_date: string;
  end_date: string;
  status: string;
}): UnavailableRange {
  return {
    startDate: row.start_date,
    endDate: row.end_date,
    status: row.status === "blocked" ? "blocked" : "booked",
  };
}
