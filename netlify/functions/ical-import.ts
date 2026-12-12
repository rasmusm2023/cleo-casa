import type { Config } from "@netlify/functions";
import { parseIcalRanges } from "../../src/lib/ical";
import { serviceClient } from "./_shared";

export default async function icalImport() {
  const service = serviceClient();
  await service.rpc("purge_old_requests");
  const url = process.env.AIRBNB_ICAL_URL;
  if (!url) {
    await service.from("sync_runs").insert({
      error: "AIRBNB_ICAL_URL is not set",
      finished_at: new Date().toISOString(),
    });
    return new Response(null, { status: 204 });
  }
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(20_000) });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const ranges = parseIcalRanges(await response.text());
    const replaced = await service.rpc("replace_airbnb_blocks", { ranges });
    if (replaced.error) throw new Error(replaced.error.message);
    const counts = (replaced.data ?? {}) as { imported?: number; skipped?: number };
    await service.from("sync_runs").insert({
      imported: counts.imported ?? 0,
      skipped: counts.skipped ?? 0,
      finished_at: new Date().toISOString(),
    });
  } catch (error) {
    await service.from("sync_runs").insert({
      error: error instanceof Error ? error.message : "import failed",
      finished_at: new Date().toISOString(),
    });
  }
  return new Response(null, { status: 204 });
}

export const config: Config = { schedule: "@hourly" };
