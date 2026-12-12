import { index, route, type RouteConfig } from "@react-router/dev/routes";

export default [
  index("routes/root-redirect.tsx"),
  route(":lang", "routes/lang-layout.tsx", [
    index("routes/home.tsx"),
    route("privacy", "routes/privacy.tsx"),
  ]),
  route("admin", "routes/admin/layout.tsx", [
    index("routes/admin/home.tsx"),
    route("login", "routes/admin/login.tsx"),
    route("requests", "routes/admin/requests.tsx"),
    route("pricing", "routes/admin/pricing.tsx"),
  ]),
  route("404", "routes/not-found.tsx"),
  route("*", "routes/catch-all.tsx"),
] satisfies RouteConfig;
