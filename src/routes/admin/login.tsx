import { useState } from "react";
import { useNavigate } from "react-router";
import { getContent } from "../../content";
import { getSupabase } from "../../lib/supabase";
import { siteConfig } from "../../site.config";

const fieldClass = "w-full rounded-control border border-line bg-white px-3 py-3 text-base";

export default function AdminLogin() {
  const text = getContent(siteConfig.adminLanguage).admin;
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const supabase = getSupabase();

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    const form = new FormData(event.currentTarget);
    setSending(true);
    setError(null);
    const { error: signError } = await supabase.auth.signInWithPassword({
      email: String(form.get("email") ?? ""),
      password: String(form.get("password") ?? ""),
    });
    setSending(false);
    if (signError) {
      setError(text.loginError);
      return;
    }
    navigate("/admin");
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-5">
      <p className="text-sm font-semibold">{siteConfig.name}</p>
      <h1 className="text-section mt-2 font-bold">{text.loginTitle}</h1>
      <p className="mt-3 text-ink-soft">{supabase ? text.loginIntro : text.missingConfig}</p>
      {supabase ? (
        <form className="mt-8 grid gap-3" onSubmit={(event) => void onSubmit(event)}>
          <label className="grid gap-1 text-sm">
            {text.email}
            <input className={fieldClass} name="email" type="email" autoComplete="username" required />
          </label>
          <label className="grid gap-1 text-sm">
            {text.password}
            <input className={fieldClass} name="password" type="password" autoComplete="current-password" required />
          </label>
          {error ? (
            <p role="alert" className="text-sm text-terracotta">
              {error}
            </p>
          ) : null}
          <button type="submit" className="rounded-pill bg-sea py-3 font-semibold text-white" disabled={sending}>
            {sending ? text.signingIn : text.signIn}
          </button>
        </form>
      ) : null}
    </main>
  );
}
