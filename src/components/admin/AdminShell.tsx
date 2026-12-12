import type { ReactNode } from "react";
import { NavLink } from "react-router";
import { getContent } from "../../content";
import { getSupabase } from "../../lib/supabase";
import { siteConfig } from "../../site.config";
import { useAdminSession } from "./useAdminSession";

const copy = () => getContent(siteConfig.adminLanguage).admin;

export function AdminShell({ children }: { children: ReactNode }) {
  const text = copy();
  const { ready, configured, session } = useAdminSession(true);
  if (!configured) return <p className="p-6">{text.missingConfig}</p>;
  if (!ready || !session) return <p className="p-6">{text.loading}</p>;

  async function signOut() {
    await getSupabase()?.auth.signOut();
  }

  const link = "rounded-pill px-3 py-2 text-sm";
  return (
    <div className="min-h-screen bg-sand">
      <header className="sticky top-0 z-30 border-b border-line bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <a href={`/${siteConfig.defaultLanguage}`} className="font-semibold">
            {siteConfig.name}
          </a>
          <nav className="flex flex-wrap gap-1" aria-label={text.metaTitle}>
            <NavLink to="/admin" end className={({ isActive }) => `${link} ${isActive ? "bg-sea text-white" : "text-ink"}`}>
              {text.navCalendar}
            </NavLink>
            <NavLink to="/admin/requests" className={({ isActive }) => `${link} ${isActive ? "bg-sea text-white" : "text-ink"}`}>
              {text.navRequests}
            </NavLink>
            <NavLink to="/admin/pricing" className={({ isActive }) => `${link} ${isActive ? "bg-sea text-white" : "text-ink"}`}>
              {text.navPricing}
            </NavLink>
          </nav>
          <button type="button" className="text-sm text-turquoise-ink underline" onClick={() => void signOut()}>
            {text.signOut}
          </button>
        </div>
      </header>
      <div className="mx-auto max-w-6xl px-4 py-6">{children}</div>
    </div>
  );
}
