import { CircleMarker, MapContainer, TileLayer } from "react-leaflet";
import { siteConfig } from "../site.config";
import "leaflet/dist/leaflet.css";

export function AreaMap({ label }: { label: string }) {
  const { lat, lng } = siteConfig.location;
  return (
    <MapContainer center={[lat, lng]} zoom={16} scrollWheelZoom={false} aria-label={label} className="h-full w-full">
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <CircleMarker
        center={[lat, lng]}
        radius={9}
        pathOptions={{ color: siteConfig.theme.colors.white, weight: 3, fillColor: siteConfig.theme.colors.sea, fillOpacity: 1 }}
      />
    </MapContainer>
  );
}
