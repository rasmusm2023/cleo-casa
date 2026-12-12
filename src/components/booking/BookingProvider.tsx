import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { siteConfig } from "../../site.config";
import { loadCatalog } from "../../lib/catalog";
import type { Catalog } from "../../lib/models";
import { getSupabase } from "../../lib/supabase";

type Status = "loading" | "ready" | "unavailable";

type BookingContextValue = {
  arrival: string | null;
  departure: string | null;
  guests: number;
  setStay: (arrival: string | null, departure: string | null) => void;
  setGuests: (guests: number) => void;
  calendarRequest: number;
  requestCalendar: () => void;
  catalog: Catalog | null;
  catalogStatus: Status;
  maxGuests: number;
};

const BookingContext = createContext<BookingContextValue | null>(null);

export function BookingProvider({ children }: { children: ReactNode }) {
  const [arrival, setArrival] = useState<string | null>(null);
  const [departure, setDeparture] = useState<string | null>(null);
  const [guests, setGuests] = useState(Math.min(2, siteConfig.listing.maxGuests));
  const [calendarRequest, setCalendarRequest] = useState(0);
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [catalogStatus, setCatalogStatus] = useState<Status>("loading");

  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase) {
      setCatalogStatus("unavailable");
      return;
    }
    let cancelled = false;
    void loadCatalog(supabase).then((next) => {
      if (cancelled) return;
      if (!next) setCatalogStatus("unavailable");
      else {
        setCatalog(next);
        setCatalogStatus("ready");
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const maxGuests = catalog?.settings.maxGuests ?? siteConfig.listing.maxGuests;

  useEffect(() => {
    if (guests > maxGuests) setGuests(maxGuests);
  }, [guests, maxGuests]);

  const value = useMemo<BookingContextValue>(
    () => ({
      arrival,
      departure,
      guests,
      setStay: (nextArrival, nextDeparture) => {
        setArrival(nextArrival);
        setDeparture(nextDeparture);
      },
      setGuests,
      calendarRequest,
      requestCalendar: () => setCalendarRequest((count) => count + 1),
      catalog,
      catalogStatus,
      maxGuests,
    }),
    [arrival, departure, guests, calendarRequest, catalog, catalogStatus, maxGuests],
  );

  return <BookingContext.Provider value={value}>{children}</BookingContext.Provider>;
}

export function useBooking(): BookingContextValue {
  const value = useContext(BookingContext);
  if (!value) throw new Error("useBooking must be used inside BookingProvider");
  return value;
}
