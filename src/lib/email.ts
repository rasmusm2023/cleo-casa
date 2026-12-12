import type { SiteContent } from "../content/types";
import { siteConfig, type Language } from "../site.config";
import { escapeHtml, fill, formatLongDate, formatMoney } from "./format";

export type Mail = { subject: string; html: string; text: string };

type StayDetails = {
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  message: string;
  arrival: string;
  departure: string;
  guests: number;
  totalCents: number;
  lang: Language;
  hours: number;
};

export function guestReceivedMail(content: SiteContent, details: StayDetails): Mail {
  const vars = varsFor(details);
  const subject = fill(content.emails.guestReceivedSubject, vars);
  const paragraphs = [
    fill(content.emails.guestGreeting, vars),
    fill(content.emails.guestReceivedBody, vars),
    fill(content.emails.guestNotConfirmed, vars),
    fill(content.emails.guestReceivedClosing, vars),
  ];
  return render(subject, paragraphs);
}

export function guestAcceptedMail(content: SiteContent, details: StayDetails): Mail {
  const vars = varsFor(details);
  return render(fill(content.emails.guestAcceptedSubject, vars), [
    fill(content.emails.guestGreeting, vars),
    fill(content.emails.guestAcceptedBody, vars),
    fill(content.emails.guestAcceptedPayment, vars),
    fill(content.emails.guestAcceptedClosing, vars),
  ]);
}

export function guestDeclinedMail(content: SiteContent, details: StayDetails): Mail {
  const vars = varsFor(details);
  return render(fill(content.emails.guestDeclinedSubject, vars), [
    fill(content.emails.guestGreeting, vars),
    fill(content.emails.guestDeclinedBody, vars),
    fill(content.emails.guestDeclinedClosing, vars),
  ]);
}

export function ownerMail(content: SiteContent, details: StayDetails, requestId: string): Mail {
  const vars = varsFor(details);
  const link = `${siteConfig.domain}/admin/requests?id=${requestId}`;
  const rows = [
    [content.emails.fieldName, details.guestName],
    [content.emails.fieldEmail, details.guestEmail],
    [content.emails.fieldPhone, details.guestPhone],
    [content.emails.fieldArrival, vars.arrival ?? ""],
    [content.emails.fieldDeparture, vars.departure ?? ""],
    [content.emails.fieldGuests, String(details.guests)],
    [content.emails.fieldTotal, vars.total ?? ""],
    [content.emails.fieldMessage, details.message || "—"],
  ];
  const subject = fill(content.emails.ownerSubject, vars);
  const intro = fill(content.emails.ownerIntro, vars);
  const text = [
    intro,
    ...rows.map(([label, value]) => `${label}: ${value}`),
    `${content.emails.ownerCta}: ${link}`,
  ].join("\n");
  const html = `<div style="font-family:Georgia,serif;color:#1F1A17;line-height:1.6">
    <p>${escapeHtml(intro)}</p>
    <table style="border-collapse:collapse">
      ${rows
        .map(
          ([label, value]) =>
            `<tr><td style="padding:4px 16px 4px 0;color:#5E584F">${escapeHtml(label ?? "")}</td><td style="padding:4px 0">${escapeHtml(value ?? "")}</td></tr>`,
        )
        .join("")}
    </table>
    <p><a href="${escapeHtml(link)}" style="color:#1B4F7A">${escapeHtml(content.emails.ownerCta)}</a></p>
  </div>`;
  return { subject, html, text };
}

function varsFor(details: StayDetails): Record<string, string> {
  return {
    name: siteConfig.name,
    guest: details.guestName,
    arrival: formatLongDate(details.arrival, details.lang),
    departure: formatLongDate(details.departure, details.lang),
    guests: String(details.guests),
    total: formatMoney(details.totalCents, details.lang),
    hours: String(details.hours),
  };
}

function render(subject: string, paragraphs: string[]): Mail {
  const text = paragraphs.join("\n\n");
  const html = `<div style="font-family:Georgia,serif;color:#1F1A17;line-height:1.6;max-width:36rem">
    ${paragraphs
      .map((paragraph) =>
        paragraph
          .split("\n")
          .map((line) => `<p>${escapeHtml(line)}</p>`)
          .join(""),
      )
      .join("")}
  </div>`;
  return { subject, html, text };
}
