import {
  AirVent,
  Bath,
  BedDouble,
  Car,
  Coffee,
  MapPin,
  Ruler,
  Star,
  Tv,
  Umbrella,
  Users,
  UtensilsCrossed,
  WashingMachine,
  Waves,
  Wifi,
  type LucideIcon,
} from "lucide-react";

const icons: Record<string, LucideIcon> = {
  ac: AirVent,
  wifi: Wifi,
  pool: Waves,
  parking: Car,
  beach: Umbrella,
  washer: WashingMachine,
  kitchen: UtensilsCrossed,
  tv: Tv,
  coffee: Coffee,
  users: Users,
  bed: BedDouble,
  bath: Bath,
  area: Ruler,
  pin: MapPin,
  star: Star,
};

export function Icon({ name, className }: { name: string; className?: string }) {
  const Glyph = icons[name];
  if (!Glyph) return <span aria-hidden className={`inline-block h-2 w-2 rounded-full bg-current ${className ?? ""}`} />;
  return <Glyph aria-hidden className={className} strokeWidth={1.6} />;
}
