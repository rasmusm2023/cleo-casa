import { enGB, es, sv } from "react-day-picker/locale";
import type { Language } from "../site.config";

export const dayPickerLocales = {
  en: enGB,
  sv,
  es,
} satisfies Record<Language, typeof enGB>;
