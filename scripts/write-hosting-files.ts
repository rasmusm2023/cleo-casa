import { mkdirSync, writeFileSync } from "node:fs";
import { siteConfig } from "../src/site.config";

mkdirSync("public", { recursive: true });

const lang = siteConfig.defaultLanguage;
const redirects = [
  `# Generated from site.config.ts. Do not edit by hand.`,
  `/  /${lang}  302!`,
  `/admin  /index.html  200`,
  `/admin/*  /index.html  200`,
  ``,
].join("\n");

const robots = [`User-agent: *`, `Disallow: /admin`, ``, `Sitemap: ${siteConfig.domain}/sitemap.xml`, ``].join("\n");

const urls = siteConfig.languages.flatMap((language) => [
  `${siteConfig.domain}/${language.code}`,
  `${siteConfig.domain}/${language.code}/privacy`,
]);
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((url) => `  <url><loc>${url}</loc></url>`).join("\n")}
</urlset>
`;

const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">
  <rect width="32" height="32" rx="8" fill="${siteConfig.theme.colors.sea}"/>
  <path d="M4 20c2.4-2.2 3.8-2.2 6.2 0s3.8 2.2 6.2 0 3.8-2.2 6.2 0 3.8 2.2 6.2 0" fill="none" stroke="${siteConfig.theme.colors.sand}" stroke-width="2" stroke-linecap="round"/>
</svg>
`;

writeFileSync("public/_redirects", redirects);
writeFileSync("public/robots.txt", robots);
writeFileSync("public/sitemap.xml", sitemap);
writeFileSync("public/favicon.svg", favicon);
console.log("Wrote hosting files for", siteConfig.domain);
