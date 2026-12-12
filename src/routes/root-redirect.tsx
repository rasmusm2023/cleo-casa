import { Navigate, redirect } from "react-router";
import { siteConfig } from "../site.config";

export function clientLoader() {
  return redirect(`/${siteConfig.defaultLanguage}`);
}

export default function RootRedirect() {
  return <Navigate to={`/${siteConfig.defaultLanguage}`} replace />;
}
