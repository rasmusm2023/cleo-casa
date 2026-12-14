import type { MetaDescriptor } from "react-router";
import { getContent, languageMeta } from "../content";
import { siteConfig, type Language } from "../site.config";

export function pageMeta(lang: Language, suffix: "" | "/privacy"): MetaDescriptor[] {
  const content = getContent(lang);
  const title = suffix === "/privacy" ? `${content.privacy.title} · ${siteConfig.name}` : content.meta.title;
  const description = suffix === "/privacy" ? content.privacy.intro : content.meta.description;
  const canonical = `${siteConfig.domain}/${lang}${suffix}`;
  const alternates: MetaDescriptor[] = siteConfig.languages.map((language) => ({
    tagName: "link",
    rel: "alternate",
    hrefLang: language.code,
    href: `${siteConfig.domain}/${language.code}${suffix}`,
  }));
  alternates.push({
    tagName: "link",
    rel: "alternate",
    hrefLang: "x-default",
    href: `${siteConfig.domain}/${siteConfig.defaultLanguage}${suffix}`,
  });
  return [
    { title },
    { name: "description", content: description },
    { tagName: "link", rel: "canonical", href: canonical },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { property: "og:url", content: canonical },
    { property: "og:locale", content: languageMeta(lang).ogLocale },
    { property: "og:image", content: `${siteConfig.domain}/images/og.jpg` },
    { property: "og:image:alt", content: content.meta.ogAlt },
    { name: "twitter:card", content: "summary_large_image" },
    ...alternates,
  ];
}

export function vacationRentalJsonLd(lang: Language): string {
  const content = getContent(lang);
  const amenities = content.amenities.groups.flatMap((group) => group.items);
  const data = {
    "@context": "https://schema.org",
    "@type": ["VacationRental", "LodgingBusiness"],
    name: siteConfig.name,
    description: content.meta.description,
    url: `${siteConfig.domain}/${lang}`,
    image: `${siteConfig.domain}/images/og.jpg`,
    address: {
      "@type": "PostalAddress",
      streetAddress: siteConfig.location.streetAddress,
      postalCode: siteConfig.location.postalCode,
      addressLocality: siteConfig.location.locality,
      addressRegion: siteConfig.location.region,
      addressCountry: siteConfig.location.country,
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: siteConfig.location.lat,
      longitude: siteConfig.location.lng,
    },
    numberOfRooms: siteConfig.listing.bedrooms,
    occupancy: { "@type": "QuantitativeValue", maxValue: siteConfig.listing.maxGuests },
    floorSize: {
      "@type": "QuantitativeValue",
      value: siteConfig.listing.floorSizeM2,
      unitCode: "MTK",
    },
    currenciesAccepted: siteConfig.currency,
    amenityFeature: amenities.map((item) => ({
      "@type": "LocationFeatureSpecification",
      name: item.label,
      value: true,
    })),
  };
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
