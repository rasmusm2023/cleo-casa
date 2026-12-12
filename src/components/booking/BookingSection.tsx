import { useEffect, useState, type ComponentType } from "react";
import type { SiteContent } from "../../content/types";
import { siteConfig, type Language } from "../../site.config";

type WidgetProps = { lang: Language; content: SiteContent };

export function BookingSection({ lang, content }: WidgetProps) {
  const [Widget, setWidget] = useState<ComponentType<WidgetProps> | null>(null);

  useEffect(() => {
    let cancelled = false;
    void import("./BookingWidget").then((module) => {
      if (!cancelled) setWidget(() => module.BookingWidget);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section id={siteConfig.anchors.book} className="scroll-mt-24 bg-sand-deep py-20 md:py-28">
      <div className="mx-auto max-w-6xl px-5 md:px-8">
        <h2 className="text-section font-bold">{content.booking.title}</h2>
        <p className="mt-4 max-w-2xl text-ink-soft">{content.booking.intro}</p>
        {Widget ? (
          <Widget lang={lang} content={content} />
        ) : (
          <div className="mt-10 min-h-[28rem] rounded-card bg-white" aria-hidden />
        )}
      </div>
    </section>
  );
}
