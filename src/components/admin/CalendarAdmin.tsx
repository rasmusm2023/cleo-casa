import { useCallback, useEffect, useRef, useState } from "react";
import { getContent } from "../../content";
import { rangesOverlap } from "../../lib/availability";
import { addDaysIso, inclusiveRange, monthCells, shiftMonth, todayInTimeZone } from "../../lib/dates";
import { fill, formatMonth } from "../../lib/format";
import type { Block, BookingRequest, SyncRun } from "../../lib/models";
import { mapBlock, mapRequest, mapSync, type BlockRow, type RequestRow, type SyncRow } from "../../lib/rows";
import { getSupabase } from "../../lib/supabase";
import { siteConfig } from "../../site.config";

type Editor = {
  id?: string;
  start: string;
  endExclusive: string;
  status: "booked" | "blocked";
  note: string;
};

export function CalendarAdmin() {
  const text = getContent(siteConfig.adminLanguage).admin;
  const lang = siteConfig.adminLanguage;
  const today = todayInTimeZone(siteConfig.timezone);
  const [cursor, setCursor] = useState(() => {
    const [year, month] = today.split("-").map(Number);
    return { year: year ?? 2026, month: month ?? 1 };
  });
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [requests, setRequests] = useState<BookingRequest[]>([]);
  const [sync, setSync] = useState<SyncRun | null>(null);
  const [drag, setDrag] = useState<{ anchor: string; current: string } | null>(null);
  const dragRef = useRef<{ anchor: string; current: string } | null>(null);
  const [editor, setEditor] = useState<Editor | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const supabase = getSupabase();
    if (!supabase) return;
    const [blockRes, requestRes, syncRes] = await Promise.all([
      supabase.from("blocks").select("*"),
      supabase.from("booking_requests").select("*").eq("status", "pending"),
      supabase.from("sync_runs").select("*").order("started_at", { ascending: false }).limit(1),
    ]);
    if (blockRes.data) setBlocks((blockRes.data as BlockRow[]).map(mapBlock));
    if (requestRes.data) setRequests((requestRes.data as RequestRow[]).map(mapRequest));
    const latest = (syncRes.data as SyncRow[] | null)?.[0];
    setSync(latest ? mapSync(latest) : null);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function dayFromPoint(x: number, y: number) {
    const element = document.elementFromPoint(x, y);
    return element?.closest("[data-day]")?.getAttribute("data-day") ?? null;
  }

  function finish(anchor: string, current: string) {
    const { start, endInclusive } = inclusiveRange(anchor, current);
    const endExclusive = addDaysIso(endInclusive, 1);
    const covering = blocks.find((block) => rangesOverlap(start, endExclusive, block.startDate, block.endDate));
    if (start === endInclusive && covering?.source === "airbnb") {
      setNotice(text.airbnbLocked);
      setEditor(null);
      return;
    }
    if (start === endInclusive && covering && covering.source !== "airbnb") {
      if (editor?.id === covering.id) {
        void remove(covering.id);
        return;
      }
      setEditor({
        id: covering.id,
        start: covering.startDate,
        endExclusive: covering.endDate,
        status: covering.status,
        note: covering.note ?? "",
      });
      return;
    }
    if (blocks.some((block) => block.source === "airbnb" && rangesOverlap(start, endExclusive, block.startDate, block.endDate))) {
      setNotice(text.airbnbLocked);
      return;
    }
    const exact = blocks.find((block) => block.source === "admin" && block.startDate === start && block.endDate === endExclusive);
    setEditor({
      id: exact?.id,
      start,
      endExclusive,
      status: exact?.status ?? "blocked",
      note: exact?.note ?? "",
    });
  }

  async function save() {
    if (!editor) return;
    const supabase = getSupabase();
    if (!supabase) return;
    const clash = blocks.some(
      (block) => block.id !== editor.id && rangesOverlap(editor.start, editor.endExclusive, block.startDate, block.endDate),
    );
    if (clash) {
      setNotice(text.overlap);
      return;
    }
    setSaving(true);
    const payload = {
      start_date: editor.start,
      end_date: editor.endExclusive,
      status: editor.status,
      source: "admin" as const,
      note: editor.note.trim() || null,
    };
    const result = editor.id
      ? await supabase.from("blocks").update(payload).eq("id", editor.id)
      : await supabase.from("blocks").insert(payload);
    setSaving(false);
    if (result.error) {
      setNotice(result.error.code === "23P01" ? text.overlap : text.blockError);
      return;
    }
    setNotice(text.blockSaved);
    setEditor(null);
    await load();
  }

  async function remove(id: string) {
    const supabase = getSupabase();
    if (!supabase) return;
    const { error } = await supabase.from("blocks").delete().eq("id", id);
    if (error) {
      setNotice(text.blockError);
      return;
    }
    setNotice(text.blockRemoved);
    setEditor(null);
    await load();
  }

  const cells = monthCells(cursor.year, cursor.month);
  const preview = drag ? inclusiveRange(drag.anchor, drag.current) : null;

  return (
    <section>
      <h1 className="text-section font-bold">{text.calendarTitle}</h1>
      <p className="mt-2 max-w-2xl text-sm text-ink-soft">{text.calendarHelp}</p>
      <p className="mt-3 text-sm text-ink-soft">{syncLine(text, sync, lang)}</p>
      {notice ? (
        <p role="status" className="mt-3 text-sm">
          {notice}
        </p>
      ) : null}
      <div className="mt-6 flex items-center justify-between">
        <button type="button" className="rounded-pill border border-line bg-white px-3 py-2 text-sm" aria-label={text.previousMonth} onClick={() => setCursor((value) => shiftMonth(value.year, value.month, -1))}>
          ←
        </button>
        <h2 className="font-semibold capitalize">{formatMonth(cursor.year, cursor.month, lang)}</h2>
        <button type="button" className="rounded-pill border border-line bg-white px-3 py-2 text-sm" aria-label={text.nextMonth} onClick={() => setCursor((value) => shiftMonth(value.year, value.month, 1))}>
          →
        </button>
      </div>
      <div className="mt-4 grid grid-cols-7 gap-1 text-center text-xs text-ink-soft">
        {text.weekdays.map((day) => (
          <div key={day}>{day}</div>
        ))}
      </div>
      <div
        className="mt-1 grid grid-cols-7 gap-1"
        onPointerDown={(event) => {
          const day = dayFromPoint(event.clientX, event.clientY);
          if (!day) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          dragRef.current = { anchor: day, current: day };
          setDrag(dragRef.current);
        }}
        onPointerMove={(event) => {
          if (!dragRef.current) return;
          const day = dayFromPoint(event.clientX, event.clientY);
          if (!day || day === dragRef.current.current) return;
          dragRef.current = { ...dragRef.current, current: day };
          setDrag(dragRef.current);
        }}
        onPointerUp={() => {
          const current = dragRef.current;
          dragRef.current = null;
          setDrag(null);
          if (current) finish(current.anchor, current.current);
        }}
      >
        {cells.map((day, index) => {
          if (!day) return <div key={`empty-${index}`} />;
          const block = blocks.find((item) => item.startDate <= day && day < item.endDate);
          const pending = requests.some((item) => item.arrival <= day && day < item.departure);
          const inPreview = preview ? day >= preview.start && day <= preview.endInclusive : false;
          const tone = block?.source === "airbnb"
            ? "bg-turquoise text-white"
            : block?.status === "booked"
              ? "bg-sea text-white"
              : block?.status === "blocked"
                ? "bg-terracotta text-white"
                : inPreview
                  ? "bg-sea/15"
                  : "bg-white";
          return (
            <button
              key={day}
              type="button"
              data-day={day}
              className={`relative min-h-12 rounded-control text-sm ${tone} ${day === today ? "ring-2 ring-turquoise" : ""}`}
            >
              {Number(day.slice(8))}
              {pending ? <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-amber" /> : null}
              {block?.source === "airbnb" ? <span className="absolute bottom-1 left-1 text-[10px]">⌂</span> : null}
            </button>
          );
        })}
      </div>
      <ul className="mt-4 flex flex-wrap gap-3 text-sm">
        <li>{text.booked}</li>
        <li>{text.blocked}</li>
        <li>{text.airbnb}</li>
        <li>{text.pending}</li>
      </ul>
      {editor ? (
        <div className="mt-6 rounded-card bg-white p-5 shadow-card">
          <p className="font-semibold">
            {editor.start} – {addDaysIso(editor.endExclusive, -1)}
          </p>
          <div className="mt-3 flex gap-2">
            {(["blocked", "booked"] as const).map((status) => (
              <button key={status} type="button" className={`rounded-pill px-3 py-2 text-sm ${editor.status === status ? "bg-sea text-white" : "bg-sand"}`} onClick={() => setEditor({ ...editor, status })}>
                {status === "blocked" ? text.blocked : text.booked}
              </button>
            ))}
          </div>
          <label className="mt-3 grid gap-1 text-sm">
            {text.note}
            <input className="rounded-control border border-line px-3 py-2" value={editor.note} onChange={(event) => setEditor({ ...editor, note: event.target.value })} />
          </label>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" className="rounded-pill bg-sea px-4 py-2 text-sm font-semibold text-white" disabled={saving} onClick={() => void save()}>
              {saving ? text.saving : text.save}
            </button>
            {editor.id ? (
              <button type="button" className="rounded-pill border border-line px-4 py-2 text-sm" onClick={() => void remove(editor.id!)}>
                {text.remove}
              </button>
            ) : null}
            <button type="button" className="rounded-pill px-4 py-2 text-sm" onClick={() => setEditor(null)}>
              {text.cancel}
            </button>
          </div>
        </div>
      ) : null}
    </section>
  );
}

function syncLine(
  text: ReturnType<typeof getContent>["admin"],
  sync: SyncRun | null,
  lang: typeof siteConfig.adminLanguage,
) {
  if (!sync) return text.syncNever;
  if (sync.error) return fill(text.syncError, { error: sync.error });
  const time = new Intl.DateTimeFormat(lang === "sv" ? "sv-SE" : lang === "es" ? "es-ES" : "en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(sync.finishedAt ?? sync.startedAt));
  return fill(text.syncOk, { time, imported: sync.imported, skipped: sync.skipped });
}
