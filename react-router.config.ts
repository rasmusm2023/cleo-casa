import type { Config } from "@react-router/dev/config";
import { siteConfig } from "./src/site.config";

const languages = siteConfig.languages.map((language) => language.code);

export default {
  appDirectory: "src",
  ssr: false,
  prerender: [...languages.flatMap((lang) => [`/${lang}`, `/${lang}/privacy`]), "/404"],
} satisfies Config;
