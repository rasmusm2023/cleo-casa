const defaultWidths = [640, 960, 1280, 1920];

type Props = {
  name: string;
  alt: string;
  sizes: string;
  priority?: boolean;
  fill?: boolean;
  className?: string;
  widths?: number[];
};

export function Picture({
  name,
  alt,
  sizes,
  priority = false,
  fill = false,
  className = "",
  widths = defaultWidths,
}: Props) {
  const avif = widths.map((width) => `/images/${name}-${width}.avif ${width}w`).join(", ");
  const webp = widths.map((width) => `/images/${name}-${width}.webp ${width}w`).join(", ");
  return (
    <picture className={fill ? "absolute inset-0 block h-full w-full" : "block h-full w-full"}>
      <source type="image/avif" srcSet={avif} sizes={sizes} />
      <source type="image/webp" srcSet={webp} sizes={sizes} />
      <img
        src={`/images/${name}-1280.webp`}
        alt={alt}
        sizes={sizes}
        width={1600}
        height={1067}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : "auto"}
        decoding="async"
        className={`h-full w-full object-cover ${className}`}
      />
    </picture>
  );
}
