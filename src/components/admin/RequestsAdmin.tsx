import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { getContent, isLanguage } from "../../content";
import { rangesOverlap } from "../../lib/availability";
import { formatLongDate, formatMoney } from "../../lib/format";
import type { Block, BookingRequest, RequestStatus } from "../../lib/models";
import { mapBlock, mapRequest, type BlockRow, type RequestRow } from "../../lib/rows";
import { getSupabase } from "../../lib/supabase";
import { siteConfig } from "../../site.config";

export function RequestsAdmin() {
  const text = getContent(siteConfig.adminLanguage).admin;
  const [tab, setTab] = useState<RequestStatus>("pending");
  const [requests, setRequests] = useState<BookingRequest[]>([]);
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [confirm, setConfirm] = useState<{ id: string; action: "accept" | "decline" } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [params] = useSearchParams();
  const focusId = params.get("id");

  async function load() {
    const supabase = getSupabase();
    if (!supabase) return;
    const [requestRes, blockRes] = await Promise.all([
      supabase.from("booking_requests").select("*").order("created_at", { ascending: false }),
      supabase.from("blocks").select("*"),
    ]);
    if (requestRes.data) setRequests((requestRes.data as RequestRow[]).map(mapRequest));
    if (blockRes.data) setBlocks((blockRes.data as BlockRow[]).map(mapBlock));
  }

  useEffect(() => {
    void load();
  }, []);

  async function decide(action: "accept" | "decline" | "resend", id: string) {
    const supabase = getSupabase();
    const session = (await supabase?.auth.getSession())?.data.session;
    if (!session) return;
    const response = await fetch("/.netlify/functions/booking-decision", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${session.access_token}` },
      body: JSON.stringify({ requestId: id, action }),
    });
    const body = (await response.json()) as { ok?: boolean; emailSent?: boolean; error?: string };
    if (response.status === 409) setNotice(text.conflictError);
    else if (!response.ok || !body.ok) setNotice(text.decisionError);
    else setNotice(body.emailSent ? text.sent : text.emailNotSent);
    setConfirm(null);
    await load();
  }

  const visible = requests.filter((request) => request.status === tab);
  const tabs: RequestStatus[] = ["pending", "accepted", "declined"];

  return (
    <section>
      <h1 className="text-section font-bold">{text.requestsTitle}</h1>
      {notice ? <p className="mt-3 text-sm">{notice}</p> : null}
      <div className="mt-4 flex flex-wrap gap-2">
        {tabs.map((status) => (
          <button key={status} type="button" className={`rounded-pill px-3 py-2 text-sm ${tab === status ? "bg-sea text-white" : "bg-white"}`} onClick={() => setTab(status)}>
            {status === "pending" ? text.pendingTab : status === "accepted" ? text.acceptedTab : text.declinedTab}
          </button>
        ))}
      </div>
      {visible.length === 0 ? <p className="mt-6 text-ink-soft">{text.empty}</p> : null}
      <ul className="mt-6 grid gap-4">
        {visible.map((request) => {
          const overlap =
            blocks.some((block) => rangesOverlap(request.arrival, request.departure, block.startDate, block.endDate)) ||
            requests.some(
              (other) =>
                other.id !== request.id &&
                other.status === "pending" &&
                rangesOverlap(request.arrival, request.departure, other.arrival, other.departure),
            );
          const lang = isLanguage(request.language) ? request.language : siteConfig.defaultLanguage;
          return (
            <li key={request.id} id={request.id} className={`rounded-card bg-white p-5 shadow-card ${focusId === request.id ? "ring-2 ring-turquoise" : ""}`}>
              <p className="font-semibold">{request.guestName}</p>
              <p className="text-sm text-ink-soft">
                {formatLongDate(request.arrival, lang)} – {formatLongDate(request.departure, lang)} · {request.guests}
              </p>
              <p className="mt-2">{formatMoney(request.totalCents, lang)}</p>
              <p className="mt-1 text-sm">
                <a href={`mailto:${request.guestEmail}`}>{request.guestEmail}</a> · {request.guestPhone}
              </p>
              {request.message ? <p className="mt-2 text-sm text-ink-soft">{request.message}</p> : null}
              {overlap ? <p className="mt-2 text-sm text-terracotta">{text.overlapWarning}</p> : null}
              {!request.guestNotifiedAt && request.status !== "pending" ? <p className="mt-2 text-sm">{text.emailNotSent}</p> : null}
              <div className="mt-4 flex flex-wrap gap-2">
                {request.status === "pending" ? (
                  <>
                    <button type="button" className="rounded-pill bg-sea px-4 py-2 text-sm text-white" onClick={() => setConfirm({ id: request.id, action: "accept" })}>
                      {text.accept}
                    </button>
                    <button type="button" className="rounded-pill border border-line px-4 py-2 text-sm" onClick={() => setConfirm({ id: request.id, action: "decline" })}>
                      {text.decline}
                    </button>
                  </>
                ) : (
                  <button type="button" className="rounded-pill border border-line px-4 py-2 text-sm" onClick={() => void decide("resend", request.id)}>
                    {text.resend}
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      {confirm ? (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 p-4 sm:items-center">
          <div className="w-full max-w-md rounded-card bg-white p-5">
            <p>{confirm.action === "accept" ? text.confirmAccept : text.confirmDecline}</p>
            <div className="mt-4 flex gap-2">
              <button type="button" className="rounded-pill bg-sea px-4 py-2 text-sm text-white" onClick={() => void decide(confirm.action, confirm.id)}>
                {text.confirm}
              </button>
              <button type="button" className="rounded-pill px-4 py-2 text-sm" onClick={() => setConfirm(null)}>
                {text.cancel}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
