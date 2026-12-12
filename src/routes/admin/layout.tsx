import { Outlet } from "react-router";
import { getContent } from "../../content";
import { siteConfig } from "../../site.config";

export function meta() {
  const content = getContent(siteConfig.adminLanguage);
  return [
    { title: content.admin.metaTitle },
    { name: "robots", content: "noindex, nofollow" },
  ];
}

export default function AdminLayout() {
  return <Outlet />;
}
