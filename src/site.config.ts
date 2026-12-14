/**
 * Everything that changes when this repo is copied for another property.
 * Components read this file. They do not hard-code the name, currency, or colours.
 *
 * TODO: replace the preview domain with the real domain, and replace Instagram and Airbnb URLs before launch.
 * TODO: keep `listing` in sync with the about-stats in the content files.
 * The map pin is the OpenStreetMap centre of Calle Ulpiano. The building number is not mapped there.
 */
const languages = [
  { code: "en", label: "English", short: "En", intl: "en-GB", ogLocale: "en_GB" },
  { code: "sv", label: "Svenska", short: "Sv", intl: "sv-SE", ogLocale: "sv_SE" },
  { code: "es", label: "Español", short: "Es", intl: "es-ES", ogLocale: "es_ES" },
] as const;

export type Language = (typeof languages)[number]["code"];

export const siteConfig = {
  name: "Cleo Casa",
  domain: "https://cleo-casa.netlify.app",
  defaultLanguage: "en" as Language,
  adminLanguage: "sv" as Language,
  currency: "EUR",
  timezone: "Europe/Madrid",
  contactEmail: "info@cleocasa.com",
  airbnbUrl: "https://www.airbnb.com/",
  instagramUrl: "https://www.instagram.com/",
  location: {
    streetAddress: "C. Ulpiano 70",
    postalCode: "03182",
    building: "Casa Ulpiano",
    locality: "Torrevieja",
    region: "Alicante",
    country: "ES",
    areaLabel: "Costa Blanca",
    lat: 37.9764249,
    lng: -0.6749271,
  },
  listing: {
    bedrooms: 2,
    bathrooms: 1,
    floorSizeM2: 70,
    maxGuests: 4,
  },
  languages,
  anchors: {
    flat: "flat",
    gallery: "gallery",
    area: "area",
    book: "book",
  },
  theme: {
    colors: {
      sand: "#F8F6F2",
      sandDeep: "#F0EBE1",
      sea: "#1B4F7A",
      seaDeep: "#143A5C",
      seaGlow: "#2A6A9A",
      turquoise: "#1F9A8A",
      turquoiseInk: "#0F6E62",
      terracotta: "#C4654A",
      ink: "#1F1A17",
      inkSoft: "#5E584F",
      line: "#E4DBD0",
      white: "#FFFFFF",
      amber: "#C9842A",
    },
    fonts: {
      sans: '"Plus Jakarta Sans"',
      serif: "Fraunces",
    },
    radii: {
      control: "12px",
      card: "24px",
      image: "28px",
      pill: "999px",
    },
    shadows: {
      bar: "0 18px 50px rgb(20 40 60 / 0.16)",
      card: "0 16px 40px rgb(28 25 23 / 0.08)",
    },
  },
} as const;

export function themeCss(): string {
  const { colors, fonts, radii, shadows } = siteConfig.theme;
  const declarations = [
    ...Object.entries(colors).map(([key, value]) => `--${camelToKebab(key)}:${value}`),
    `--font-sans:${fonts.sans}`,
    `--font-serif:${fonts.serif}`,
    `--radius-control:${radii.control}`,
    `--radius-card:${radii.card}`,
    `--radius-image:${radii.image}`,
    `--radius-pill:${radii.pill}`,
    `--shadow-bar:${shadows.bar}`,
    `--shadow-card:${shadows.card}`,
  ];
  return `:root{${declarations.join(";")}}`;
}

function camelToKebab(value: string): string {
  return value.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
}
