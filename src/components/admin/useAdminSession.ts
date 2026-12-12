import type { Session } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { getSupabase } from "../../lib/supabase";

export function useAdminSession(protect: boolean) {
  const navigate = useNavigate();
  const location = useLocation();
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const configured = getSupabase() !== null;

  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase) {
      setReady(true);
      return;
    }
    let active = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setSession(data.session);
      setReady(true);
      if (protect && !data.session) navigate("/admin/login");
    });
    const { data } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      if (protect && !next && location.pathname !== "/admin/login") navigate("/admin/login");
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, [location.pathname, navigate, protect]);

  return { session, ready, configured };
}
