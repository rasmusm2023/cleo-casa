import { useEffect, useState } from "react";
import { getContent } from "../../content";
import { centsToEuroInput, eurosToCents } from "../../lib/format";
import { seedSettings, type Season, type Settings } from "../../lib/models";
import { mapSeason, mapSettings, settingsToRow, type SeasonRow, type SettingsRow } from "../../lib/rows";
import { getSupabase } from "../../lib/supabase";
import { siteConfig } from "../../site.config";

const fieldClass = "w-full rounded-control border border-line px-3 py-2 text-base";

export function PricingAdmin() {
  const text = getContent(siteConfig.adminLanguage).admin;
  const [settings, setSettings] = useState<Settings>(seedSettings);
  const [seasons, setSeasons] = useState<Season[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [season, setSeason] = useState({ name: "", start: "", end: "", rate: "", min: "" });

  async function load() {
    const supabase = getSupabase();
    if (!supabase) return;
    const [settingsRes, seasonsRes] = await Promise.all([
      supabase.from("settings").select("*").eq("id", 1).maybeSingle(),
      supabase.from("seasons").select("*").order("start_date"),
    ]);
    if (settingsRes.data) setSettings(mapSettings(settingsRes.data as SettingsRow));
    if (seasonsRes.data) setSeasons((seasonsRes.data as SeasonRow[]).map(mapSeason));
  }

  useEffect(() => {
    void load();
  }, []);

  async function saveSettings(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const supabase = getSupabase();
    if (!supabase) return;
    const { error } = await supabase.from("settings").upsert(settingsToRow(settings));
    setNotice(error ? text.saveError : text.saved);
  }

  function setMoney(key: "baseNightlyCents" | "cleaningFeeCents" | "extraGuestFeeCents", value: string) {
    const cents = eurosToCents(value);
    if (cents === null) return;
    setSettings({ ...settings, [key]: cents });
  }

  async function addSeason(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const supabase = getSupabase();
    const rate = eurosToCents(season.rate);
    if (!supabase || rate === null) {
      setNotice(text.saveError);
      return;
    }
    const { error } = await supabase.from("seasons").insert({
      name: season.name,
      start_date: season.start,
      end_date: season.end,
      nightly_cents: rate,
      min_nights: season.min ? Number(season.min) : null,
    });
    if (error) {
      setNotice(error.code === "23P01" ? text.seasonOverlap : text.saveError);
      return;
    }
    setSeason({ name: "", start: "", end: "", rate: "", min: "" });
    setNotice(text.saved);
    await load();
  }

  async function removeSeason(id: string) {
    const supabase = getSupabase();
    if (!supabase) return;
    const { error } = await supabase.from("seasons").delete().eq("id", id);
    setNotice(error ? text.saveError : text.saved);
    await load();
  }

  function toggleDay(day: number) {
    const current = settings.allowedCheckInIsodays ?? [];
    const next = current.includes(day) ? current.filter((value) => value !== day) : [...current, day].sort();
    setSettings({ ...settings, allowedCheckInIsodays: next.length === 0 || next.length === 7 ? null : next });
  }

  return (
    <section>
      <h1 className="text-section font-bold">{text.pricingTitle}</h1>
      <p className="mt-2 max-w-2xl text-sm text-ink-soft">{text.pricingIntro}</p>
      {notice ? <p className="mt-3 text-sm">{notice}</p> : null}
      <form className="mt-6 grid gap-4 rounded-card bg-white p-5 shadow-card md:grid-cols-2" onSubmit={(event) => void saveSettings(event)}>
        <Money label={text.baseRate} cents={settings.baseNightlyCents} onChange={(value) => setMoney("baseNightlyCents", value)} />
        <Money label={text.cleaningFee} cents={settings.cleaningFeeCents} onChange={(value) => setMoney("cleaningFeeCents", value)} />
        <Money label={text.extraGuestFee} cents={settings.extraGuestFeeCents} onChange={(value) => setMoney("extraGuestFeeCents", value)} />
        <NumberField label={text.includedGuests} value={settings.includedGuests} onChange={(value) => setSettings({ ...settings, includedGuests: value })} />
        <NumberField label={text.weeklyDiscount} value={settings.weeklyDiscountPercent} onChange={(value) => setSettings({ ...settings, weeklyDiscountPercent: value })} />
        <NumberField label={text.weeklyDiscountNights} value={settings.weeklyDiscountMinNights} onChange={(value) => setSettings({ ...settings, weeklyDiscountMinNights: value })} />
        <NumberField label={text.maxGuests} value={settings.maxGuests} onChange={(value) => setSettings({ ...settings, maxGuests: value })} />
        <NumberField label={text.minNights} value={settings.minNights} onChange={(value) => setSettings({ ...settings, minNights: value })} />
        <label className="grid gap-1 text-sm">
          {text.checkInTime}
          <input className={fieldClass} value={settings.checkInTime} onChange={(event) => setSettings({ ...settings, checkInTime: event.target.value })} required />
        </label>
        <label className="grid gap-1 text-sm">
          {text.checkOutTime}
          <input className={fieldClass} value={settings.checkOutTime} onChange={(event) => setSettings({ ...settings, checkOutTime: event.target.value })} required />
        </label>
        <NumberField label={text.responseHours} value={settings.responseHours} onChange={(value) => setSettings({ ...settings, responseHours: value })} />
        <fieldset className="md:col-span-2">
          <legend className="text-sm">{text.checkInDays}</legend>
          <p className="text-sm text-ink-soft">{text.checkInDaysHelp}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {text.weekdays.map((label, index) => {
              const day = index + 1;
              const on = settings.allowedCheckInIsodays?.includes(day) ?? false;
              return (
                <button key={label} type="button" aria-pressed={on} className={`rounded-pill px-3 py-2 text-sm ${on ? "bg-sea text-white" : "bg-sand"}`} onClick={() => toggleDay(day)}>
                  {label}
                </button>
              );
            })}
          </div>
        </fieldset>
        <button type="submit" className="rounded-pill bg-sea px-4 py-3 font-semibold text-white md:col-span-2">
          {text.savePricing}
        </button>
      </form>
      <h2 className="text-card mt-10 font-semibold">{text.seasons}</h2>
      <ul className="mt-4 grid gap-3">
        {seasons.map((item) => (
          <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-card bg-white px-4 py-3 shadow-card">
            <span>
              {item.name}: {item.startDate} – {item.endDate} · {centsToEuroInput(item.nightlyCents)} {text.perNight}
              {item.minNights ? ` · ${item.minNights}` : ""}
            </span>
            <button type="button" className="text-sm text-terracotta underline" onClick={() => void removeSeason(item.id)}>
              {text.deleteSeason}
            </button>
          </li>
        ))}
      </ul>
      <form className="mt-4 grid gap-3 rounded-card bg-white p-5 shadow-card md:grid-cols-2" onSubmit={(event) => void addSeason(event)}>
        <label className="grid gap-1 text-sm">
          {text.seasonName}
          <input className={fieldClass} value={season.name} onChange={(event) => setSeason({ ...season, name: event.target.value })} required />
        </label>
        <label className="grid gap-1 text-sm">
          {text.seasonRate}
          <input className={fieldClass} value={season.rate} onChange={(event) => setSeason({ ...season, rate: event.target.value })} required />
        </label>
        <label className="grid gap-1 text-sm">
          {text.seasonStart}
          <input className={fieldClass} type="date" value={season.start} onChange={(event) => setSeason({ ...season, start: event.target.value })} required />
        </label>
        <label className="grid gap-1 text-sm">
          {text.seasonEnd}
          <input className={fieldClass} type="date" value={season.end} onChange={(event) => setSeason({ ...season, end: event.target.value })} required />
        </label>
        <label className="grid gap-1 text-sm md:col-span-2">
          {text.seasonMin}
          <input className={fieldClass} value={season.min} placeholder={text.seasonMinOptional} onChange={(event) => setSeason({ ...season, min: event.target.value })} />
        </label>
        <button type="submit" className="rounded-pill bg-sea px-4 py-3 font-semibold text-white md:col-span-2">
          {text.addSeason}
        </button>
      </form>
    </section>
  );
}

function Money({ label, cents, onChange }: { label: string; cents: number; onChange: (value: string) => void }) {
  const [text, setText] = useState(centsToEuroInput(cents));
  useEffect(() => {
    if (eurosToCents(text) !== cents) setText(centsToEuroInput(cents));
    // Only resync when the stored cents change from outside this field.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cents]);
  return (
    <label className="grid gap-1 text-sm">
      {label}
      <input
        className={fieldClass}
        inputMode="decimal"
        value={text}
        onChange={(event) => setText(event.target.value)}
        onBlur={() => {
          const parsed = eurosToCents(text);
          if (parsed === null) setText(centsToEuroInput(cents));
          else onChange(centsToEuroInput(parsed));
        }}
      />
    </label>
  );
}

function NumberField({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  return (
    <label className="grid gap-1 text-sm">
      {label}
      <input className={fieldClass} type="number" min={0} value={value} onChange={(event) => onChange(Number(event.target.value))} />
    </label>
  );
}
