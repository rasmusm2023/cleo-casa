import { Outlet, useLocation } from "react-router";
import { getContent, isLanguage } from "../content";
import { SiteFooter } from "../components/SiteFooter";
import { SiteHeader } from "../components/SiteHeader";
import { canonicalPath } from "../lib/paths";
import type { Language } from "../site.config";

export function loader({ params }: { params: { lang?: string } }) {
  if (!isLanguage(params.lang)) throw new Response("Not found", { status: 404 });
  return { lang: params.lang };
}

export default function LangLayout({ loaderData }: { loaderData: { lang: Language } }) {
  const content = getContent(loaderData.lang);
  const { pathname } = useLocation();
  return (
    <>
      <SiteHeader lang={loaderData.lang} content={content} overlay={canonicalPath(pathname) === `/${loaderData.lang}`} />
      <main id="content">
        <Outlet />
      </main>
      <SiteFooter lang={loaderData.lang} content={content} />
    </>
  );
}
