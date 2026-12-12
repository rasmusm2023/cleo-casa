import { timingSafeEqual } from "node:crypto";
import type { Config } from "@netlify/functions";
import { buildIcs } from "../../src/lib/ical";
import { siteConfig } from "../../src/site.config";
import { serviceClient } from "./_shared";

export default async function icalExport(req: Request) {
  if (req.method !== "GET") return new Response("Method not allowed", { status: 405 });
  const expected = process.env.ICAL_EXPORT_TOKEN ?? "";
  const token = new URL(req.url).searchParams.get("token") ?? "";
  if (!expected || !safeEqual(token, expected)) return new Response("Not found", { status: 404 });

  const service = serviceClient();
  const { data, error } = await service.from("blocks").select("id, start_date, end_date, status");
  if (error) return new Response("Unavailable", { status: 500 });
  const body = buildIcs(
    ((data ?? []) as { id: string; start_date: string; end_date: string; status: string }[]).map((block) => ({
      uid: `${block.id}@${siteConfig.domain.replace(/^https?:\/\//, "")}`,
      start: block.start_date,
      end: block.end_date,
      summary: block.status === "blocked" ? "Blocked" : "Booked",
    })),
    siteConfig.name,
  );
  return new Response(body, {
    headers: {
      "content-type": "text/calendar; charset=utf-8",
      "cache-control": "private, no-store",
    },
  });
}

function safeEqual(left: string, right: string) {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export const config: Config = { path: "/api/calendar.ics", method: "GET" };
