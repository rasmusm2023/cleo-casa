import { NotFoundPage } from "../components/NotFoundPage";
import { siteConfig } from "../site.config";

export function meta() {
  return [
    { title: `${siteConfig.name}` },
    { name: "robots", content: "noindex" },
  ];
}

export default function NotFoundRoute() {
  return <NotFoundPage />;
}
