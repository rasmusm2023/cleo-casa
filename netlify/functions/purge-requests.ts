import type { Config } from "@netlify/functions";
import { serviceClient } from "./_shared";

/** Deletes request rows 24 months after departure. The calendar block stays, without guest details. */
export default async function purgeRequests() {
  const service = serviceClient();
  await service.rpc("purge_old_requests");
  return new Response(null, { status: 204 });
}

export const config: Config = { schedule: "@hourly" };
