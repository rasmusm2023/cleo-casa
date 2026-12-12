import { addDaysIso, isValidDate } from "./dates";

export type IcalRange = { start: string; end: string };

export function unfoldIcs(raw: string): string {
  return raw.replace(/\r\n/g, "\n").replace(/\n[ \t]/g, "");
}

function icsDate(value: string): string | null {
  const match = /(\d{4})(\d{2})(\d{2})/.exec(value);
  if (!match) return null;
  const iso = `${match[1]}-${match[2]}-${match[3]}`;
  return isValidDate(iso) ? iso : null;
}

/** Airbnb all-day events use exclusive DTEND, which matches our half-open ranges. */
export function parseIcalRanges(raw: string): IcalRange[] {
  const text = unfoldIcs(raw);
  const ranges: IcalRange[] = [];
  for (const chunk of text.split("BEGIN:VEVENT").slice(1)) {
    const body = chunk.split("END:VEVENT")[0] ?? "";
    const startLine = /^DTSTART[^:\n]*:(.+)$/m.exec(body)?.[1]?.trim();
    const endLine = /^DTEND[^:\n]*:(.+)$/m.exec(body)?.[1]?.trim();
    if (!startLine) continue;
    const start = icsDate(startLine);
    if (!start) continue;
    const parsedEnd = endLine ? icsDate(endLine) : null;
    const end = parsedEnd && parsedEnd > start ? parsedEnd : addDaysIso(start, 1);
    ranges.push({ start, end });
  }
  return ranges;
}

export function buildIcs(
  events: { uid: string; start: string; end: string; summary: string }[],
  calendarName: string,
): string {
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Holiday rental//Calendar//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapeIcs(calendarName)}`,
  ];
  for (const event of events) {
    lines.push(
      "BEGIN:VEVENT",
      `UID:${escapeIcs(event.uid)}`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${event.start.replaceAll("-", "")}`,
      `DTEND;VALUE=DATE:${event.end.replaceAll("-", "")}`,
      `SUMMARY:${escapeIcs(event.summary)}`,
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  return `${lines.join("\r\n")}\r\n`;
}

function escapeIcs(value: string): string {
  return value.replaceAll("\\", "\\\\").replaceAll("\n", "\\n").replaceAll(",", "\\,").replaceAll(";", "\\;");
}
