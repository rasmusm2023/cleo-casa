import { createHash } from "node:crypto";
import type { Config } from "@netlify/functions";
import { isLanguage, getContent } from "../../src/content";
import { bookingRequestSchema } from "../../src/lib/bookingSchema";
import { todayInTimeZone } from "../../src/lib/dates";
import { guestReceivedMail, ownerMail } from "../../src/lib/email";
import { quoteStay } from "../../src/lib/pricing";
import { mapSeason, mapSettings, mapUnavailable, type SeasonRow, type SettingsRow } from "../../src/lib/rows";
import { siteConfig } from "../../src/site.config";
import { clientIp, json, sendMail, serviceClient } from "./_shared";

export default async function bookingRequest(req: Request) {
  if (req.method !== "POST") return json(405, { ok: false, error: "invalid" });
  let raw: unknown;
  try {
    const text = await req.text();
    if (text.length > 20_000) return json(400, { ok: false, error: "invalid" });
    raw = JSON.parse(text);
  } catch {
    return json(400, { ok: false, error: "invalid" });
  }
  if (raw && typeof raw === "object" && "companyWebsite" in raw && String((raw as { companyWebsite?: string }).companyWebsite ?? "").length > 0) {
    return json(200, { ok: true, emailSent: true });
  }
  const parsed = bookingRequestSchema.safeParse(raw);
  if (!parsed.success || !isLanguage(parsed.data.language)) return json(400, { ok: false, error: "invalid" });

  const service = serviceClient();
  const [settingsRes, seasonsRes, blocksRes] = await Promise.all([
    service.from("settings").select("*").eq("id", 1).maybeSingle(),
    service.from("seasons").select("*"),
    service.from("blocks").select("start_date, end_date, status"),
  ]);
  if (settingsRes.error || !settingsRes.data || seasonsRes.error || blocksRes.error) {
    return json(500, { ok: false, error: "invalid" });
  }
  const settings = mapSettings(settingsRes.data as SettingsRow);
  const ip = clientIp(req);
  const ipHash = ip ? createHash("sha256").update(ip).digest("hex") : null;
  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const emailCount = await service
    .from("booking_requests")
    .select("id", { count: "exact", head: true })
    .eq("guest_email", parsed.data.email)
    .gte("created_at", since);
  const ipCount = ipHash
    ? await service.from("booking_requests").select("id", { count: "exact", head: true }).eq("ip_hash", ipHash).gte("created_at", since)
    : { count: 0 };
  if ((emailCount.count ?? 0) >= 5 || (ipCount.count ?? 0) >= 5) return json(429, { ok: false, error: "rateLimit" });

  const quote = quoteStay({
    arrival: parsed.data.arrival,
    departure: parsed.data.departure,
    guests: parsed.data.guests,
    settings,
    seasons: ((seasonsRes.data ?? []) as SeasonRow[]).map(mapSeason),
    unavailable: ((blocksRes.data ?? []) as { start_date: string; end_date: string; status: string }[]).map(mapUnavailable),
    today: todayInTimeZone(siteConfig.timezone),
  });
  if (!quote.ok) return json(400, { ok: false, error: quote.error });

  const inserted = await service
    .from("booking_requests")
    .insert({
      language: parsed.data.language,
      arrival: parsed.data.arrival,
      departure: parsed.data.departure,
      guests: parsed.data.guests,
      nights: quote.nights,
      accommodation_cents: quote.accommodationCents,
      cleaning_fee_cents: quote.cleaningFeeCents,
      extra_guest_fee_cents: quote.extraGuestFeeCents,
      discount_cents: quote.discountCents,
      total_cents: quote.totalCents,
      breakdown: quote.breakdown,
      guest_name: parsed.data.name,
      guest_email: parsed.data.email,
      guest_phone: parsed.data.phone,
      message: parsed.data.message,
      rules_accepted: true,
      privacy_accepted: true,
      ip_hash: ipHash,
      status: "pending",
    })
    .select("id")
    .single();
  if (inserted.error || !inserted.data) return json(500, { ok: false, error: "invalid" });

  const details = {
    guestName: parsed.data.name,
    guestEmail: parsed.data.email,
    guestPhone: parsed.data.phone,
    message: parsed.data.message,
    arrival: parsed.data.arrival,
    departure: parsed.data.departure,
    guests: parsed.data.guests,
    totalCents: quote.totalCents,
    lang: parsed.data.language,
    hours: settings.responseHours,
  };
  const guestContent = getContent(parsed.data.language);
  const ownerContent = getContent(siteConfig.adminLanguage);
  const guestMail = guestReceivedMail(guestContent, details);
  const hostMail = ownerMail(ownerContent, details, inserted.data.id as string);
  const [guestSent, ownerSent] = await Promise.all([
    sendMail({ to: parsed.data.email, ...guestMail }),
    sendMail({ to: siteConfig.contactEmail, ...hostMail }),
  ]);
  if (guestSent) {
    await service.from("booking_requests").update({ guest_notified_at: new Date().toISOString() }).eq("id", inserted.data.id);
  }
  return json(200, { ok: true, emailSent: guestSent && ownerSent });
}

export const config: Config = { method: "POST" };
