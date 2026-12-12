import { useParams } from "react-router";
import { About } from "../components/About";
import { Amenities } from "../components/Amenities";
import { Area } from "../components/Area";
import { BookingBar } from "../components/BookingBar";
import { Gallery } from "../components/Gallery";
import { Hero } from "../components/Hero";
import { Marquee } from "../components/Marquee";
import { Practical } from "../components/Practical";
import { Reviews } from "../components/Reviews";
import { Spaces } from "../components/Spaces";
import { BookingProvider } from "../components/booking/BookingProvider";
import { BookingSection } from "../components/booking/BookingSection";
import { getContent, isLanguage } from "../content";
import { pageMeta, vacationRentalJsonLd } from "../lib/seo";

export function meta({ params }: { params: { lang?: string } }) {
  if (!isLanguage(params.lang)) return [];
  return pageMeta(params.lang, "");
}

export default function Home() {
  const params = useParams();
  if (!isLanguage(params.lang)) return null;
  const content = getContent(params.lang);
  return (
    <BookingProvider>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: vacationRentalJsonLd(params.lang) }} />
      <Hero hero={content.hero} />
      <BookingBar lang={params.lang} copy={content.booking} />
      <About about={content.about} />
      <Marquee items={content.marquee} label={content.marqueeLabel} />
      <Gallery gallery={content.gallery} />
      <Spaces spaces={content.spaces} />
      <Amenities amenities={content.amenities} />
      <Area area={content.area} />
      <Reviews reviews={content.reviews} />
      <BookingSection lang={params.lang} content={content} />
      <Practical practical={content.practical} faq={content.faq} />
    </BookingProvider>
  );
}
