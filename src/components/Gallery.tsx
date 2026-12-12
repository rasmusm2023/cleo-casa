import { useEffect, useId, useRef, useState, type PointerEvent } from "react";
import type { SiteContent } from "../content/types";
import { siteConfig } from "../site.config";
import { Picture } from "./Picture";
import { Reveal } from "./Reveal";

const spans = [
  "col-span-2 row-span-2",
  "col-span-1",
  "col-span-1",
  "col-span-2",
  "col-span-1",
  "col-span-1",
];

export function Gallery({ gallery }: { gallery: SiteContent["gallery"] }) {
  const [index, setIndex] = useState<number | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const open = index !== null;
  const current = index !== null ? gallery.images[index] : undefined;

  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIndex(null);
      if (event.key === "ArrowRight") setIndex((value) => (value === null ? value : (value + 1) % gallery.images.length));
      if (event.key === "ArrowLeft") {
        setIndex((value) => (value === null ? value : (value - 1 + gallery.images.length) % gallery.images.length));
      }
      if (event.key === "Tab") {
        const dialog = document.getElementById(titleId)?.closest("[role='dialog']");
        if (!(dialog instanceof HTMLElement)) return;
        const items = [...dialog.querySelectorAll<HTMLElement>("button")];
        const first = items[0];
        const last = items[items.length - 1];
        if (!first || !last) return;
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus();
    };
  }, [gallery.images.length, open, titleId]);

  function onPointerUp(event: PointerEvent<HTMLDivElement>) {
    const start = Number(event.currentTarget.dataset.x ?? 0);
    const delta = event.clientX - start;
    if (Math.abs(delta) < 40) return;
    setIndex((value) => {
      if (value === null) return value;
      return delta < 0 ? (value + 1) % gallery.images.length : (value - 1 + gallery.images.length) % gallery.images.length;
    });
  }

  return (
    <section id={siteConfig.anchors.gallery} className="scroll-mt-24 bg-sand-deep py-20 md:py-28">
      <Reveal className="mx-auto max-w-6xl px-5 md:px-8">
        <p className="text-eyebrow text-turquoise-ink">{gallery.eyebrow}</p>
        <h2 className="text-section mt-3 max-w-2xl font-bold">{gallery.title}</h2>
        <ul className="mt-10 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
          {gallery.images.map((image, imageIndex) => (
            <li key={image.name} className={spans[imageIndex] ?? "col-span-1"}>
              <button
                type="button"
                className="block h-full w-full overflow-hidden rounded-image"
                aria-label={image.alt}
                onClick={() => setIndex(imageIndex)}
              >
                <Picture name={image.name} alt={image.alt} sizes="(min-width: 768px) 25vw, 50vw" className="aspect-[4/5] min-h-full" />
              </button>
            </li>
          ))}
        </ul>
      </Reveal>
      {open && current ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/90 p-4"
          data-x="0"
          onPointerDown={(event) => {
            event.currentTarget.dataset.x = String(event.clientX);
          }}
          onPointerUp={onPointerUp}
        >
          <h2 id={titleId} className="sr-only">
            {gallery.dialog}
          </h2>
          <button ref={closeRef} type="button" className="absolute right-4 top-4 rounded-pill bg-white px-4 py-2 text-sm font-semibold" onClick={() => setIndex(null)}>
            {gallery.close}
          </button>
          <button type="button" className="absolute left-3 rounded-pill bg-white/90 px-3 py-2 text-sm md:left-6" onClick={() => setIndex((value) => (value === null ? value : (value - 1 + gallery.images.length) % gallery.images.length))}>
            {gallery.previous}
          </button>
          <figure className="max-h-[80svh] max-w-5xl overflow-hidden rounded-image">
            <Picture name={current.name} alt={current.alt} sizes="100vw" priority className="max-h-[80svh]" />
            <figcaption className="sr-only">{current.alt}</figcaption>
          </figure>
          <button type="button" className="absolute right-3 rounded-pill bg-white/90 px-3 py-2 text-sm md:right-6" onClick={() => setIndex((value) => (value === null ? value : (value + 1) % gallery.images.length))}>
            {gallery.next}
          </button>
        </div>
      ) : null}
    </section>
  );
}
