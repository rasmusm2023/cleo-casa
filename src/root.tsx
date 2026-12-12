import { useLocation, isRouteErrorResponse, Links, Meta, Outlet, Scripts, ScrollRestoration } from "react-router";
import type { ReactNode } from "react";
import { NotFoundPage } from "./components/NotFoundPage";
import { isLanguage } from "./content";
import { siteConfig, themeCss } from "./site.config";
import "./styles/theme.css";

function documentLang(pathname: string) {
  const segment = pathname.split("/")[1];
  if (segment === "admin") return siteConfig.adminLanguage;
  if (isLanguage(segment)) return segment;
  return siteConfig.defaultLanguage;
}

export function Layout({ children }: { children: ReactNode }) {
  const location = useLocation();
  const lang = documentLang(location.pathname);
  return (
    <html lang={lang} suppressHydrationWarning>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <style dangerouslySetInnerHTML={{ __html: themeCss() }} />
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <Meta />
        <Links />
      </head>
      <body className="bg-sand font-sans text-ink antialiased">
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  return <Outlet />;
}

export function HydrateFallback() {
  return <div className="min-h-screen bg-sand" />;
}

export function ErrorBoundary({ error }: { error: unknown }) {
  if (isRouteErrorResponse(error) && error.status === 404) return <NotFoundPage />;
  const message = isRouteErrorResponse(error) ? `${error.status}` : "Error";
  return (
    <main className="mx-auto max-w-lg px-5 py-24">
      <p className="text-eyebrow text-turquoise-ink">{siteConfig.name}</p>
      <h1 className="text-section mt-3 font-bold">{message}</h1>
    </main>
  );
}
