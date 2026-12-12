import type { Config } from "@netlify/functions";
import { z } from "zod";
import { getContent, isLanguage } from "../../src/content";
import { guestAcceptedMail, guestDeclinedMail, guestReceivedMail } from "../../src/lib/email";
import { mapRequest, mapSettings, type RequestRow, type SettingsRow } from "../../src/lib/rows";
import { siteConfig } from "../../src/site.config";
import { anonClient, json, sendMail, serviceClient } from "./_shared";

const bodySchema = z.object({
  requestId: z.string().uuid(),
  action: z.enum(["accept", "decline", "resend"]),
});

export default async function bookingDecision(req: Request) {
  if (req.method !== "POST") return json(405, { ok: false, error: "invalid" });
  const header = req.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) return json(401, { ok: false, error: "unauthorized" });

  const userClient = anonClient(token);
  const userResult = await userClient.auth.getUser(token);
  if (!userResult.data.user) return json(401, { ok: false, error: "unauthorized" });

  const service = serviceClient();
  const admin = await service.from("admins").select("user_id").eq("user_id", userResult.data.user.id).maybeSingle();
  if (!admin.data) return json(401, { ok: false, error: "unauthorized" });

  let payload: unknown;
  try {
    payload = JSON.parse(await req.text());
  } catch {
    return json(400, { ok: false, error: "invalid" });
  }
  const parsed = bodySchema.safeParse(payload);
  if (!parsed.success) return json(400, { ok: false, error: "invalid" });

  if (parsed.data.action === "accept" || parsed.data.action === "decline") {
    const rpc = parsed.data.action === "accept" ? "accept_booking" : "decline_booking";
    const decided = await service.rpc(rpc, { request_id: parsed.data.requestId });
    if (decided.error) {
      if (decided.error.code === "23P01") return json(409, { ok: false, error: "conflict" });
      return json(400, { ok: false, error: "invalid" });
    }
  }

  const row = await service.from("booking_requests").select("*").eq("id", parsed.data.requestId).maybeSingle();
  if (row.error || !row.data) return json(404, { ok: false, error: "invalid" });
  const request = mapRequest(row.data as RequestRow);
  const settingsRes = await service.from("settings").select("*").eq("id", 1).maybeSingle();
  const hours = settingsRes.data ? mapSettings(settingsRes.data as SettingsRow).responseHours : 24;
  const lang = isLanguage(request.language) ? request.language : siteConfig.defaultLanguage;
  const content = getContent(lang);
  const details = {
    guestName: request.guestName,
    guestEmail: request.guestEmail,
    guestPhone: request.guestPhone,
    message: request.message,
    arrival: request.arrival,
    departure: request.departure,
    guests: request.guests,
    totalCents: request.totalCents,
    lang,
    hours,
  };
  const mail =
    request.status === "accepted"
      ? guestAcceptedMail(content, details)
      : request.status === "declined"
        ? guestDeclinedMail(content, details)
        : guestReceivedMail(content, details);
  const emailSent = await sendMail({ to: request.guestEmail, ...mail });
  if (emailSent) {
    await service.from("booking_requests").update({ guest_notified_at: new Date().toISOString() }).eq("id", request.id);
  }
  return json(200, { ok: true, emailSent });
}

export const config: Config = { method: "POST" };
