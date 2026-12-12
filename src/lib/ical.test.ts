import { describe, expect, it } from "vitest";
import { buildIcs, parseIcalRanges, unfoldIcs } from "./ical";

const sample = `BEGIN:VCALENDAR\r\nBEGIN:VEVENT\r\nDTSTART;VALUE=DATE:20260701\r\nDTEND;VALUE=DATE:20260708\r\nSUMMARY:Reserved\r\nEND:VEVENT\r\nBEGIN:VEVENT\r\nDTSTART;VALUE=DATE:20260801\r\nSUMMARY:One night\r\nEND:VEVENT\r\nEND:VCALENDAR`;

describe("ical", () => {
  it("unfolds wrapped lines and reads exclusive all-day ends", () => {
    const folded = "DESCRIPTION:Hello\r\n world";
    expect(unfoldIcs(folded)).toBe("DESCRIPTION:Helloworld");
    expect(parseIcalRanges(sample)).toEqual([
      { start: "2026-07-01", end: "2026-07-08" },
      { start: "2026-08-01", end: "2026-08-02" },
    ]);
  });

  it("exports booked ranges without guest names", () => {
    const ics = buildIcs(
      [{ uid: "block-1@example.com", start: "2026-07-01", end: "2026-07-08", summary: "Booked" }],
      "Cleo Casa",
    );
    expect(ics).toContain("DTSTART;VALUE=DATE:20260701");
    expect(ics).toContain("DTEND;VALUE=DATE:20260708");
    expect(ics).toContain("SUMMARY:Booked");
    expect(ics).not.toContain("guest");
  });
});
