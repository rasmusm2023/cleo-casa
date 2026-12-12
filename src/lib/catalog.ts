import type { SupabaseClient } from "@supabase/supabase-js";
import type { Catalog } from "./models";
import { mapSeason, mapSettings, mapUnavailable, type SeasonRow, type SettingsRow } from "./rows";

export async function loadCatalog(supabase: SupabaseClient): Promise<Catalog | null> {
  const [settingsRes, seasonsRes, rangesRes] = await Promise.all([
    supabase.from("settings").select("*").eq("id", 1).maybeSingle(),
    supabase.from("seasons").select("*").order("start_date"),
    supabase.from("unavailable_ranges").select("start_date, end_date, status"),
  ]);
  if (settingsRes.error || seasonsRes.error || rangesRes.error || !settingsRes.data) return null;
  return {
    settings: mapSettings(settingsRes.data as SettingsRow),
    seasons: ((seasonsRes.data ?? []) as SeasonRow[]).map(mapSeason),
    unavailable: ((rangesRes.data ?? []) as { start_date: string; end_date: string; status: string }[]).map(
      mapUnavailable,
    ),
  };
}
