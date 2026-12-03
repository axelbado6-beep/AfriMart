import { useMemo } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { MapContainer, TileLayer, Marker, Polyline, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { ArrowLeft, Clock, Locate, MapPin, Bike, ChevronRight, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { useLocation, haversineKm } from "@/contexts/LocationContext";
import { deliveryEta, deliveryFee } from "@/lib/delivery";

const ABIDJAN = { lat: 5.348, lng: -4.027 };

const FILTERS = [
  { key: "", label: "Tous" },
  { key: "restaurant", label: "Restos" },
  { key: "epicerie", label: "Épicerie" },
  { key: "mode", label: "Mode" },
  { key: "beaute", label: "Beauté" },
  { key: "electronique", label: "Électronique" },
];

const norm = (s: string | null) =>
  (s ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

type Biz = {
  id: string;
  business_name: string;
  category: string | null;
  logo_url: string | null;
  banner_url: string | null;
  location: string | null;
  latitude: number;
  longitude: number;
  delivery_fee_base: number | null;
  delivery_fee_per_km: number | null;
};

function pinIcon(label: string, active: boolean) {
  return L.divIcon({
    className: "",
    iconSize: [0, 0],
    html: `<div class="map-pin${active ? " map-pin--active" : ""}"><span>${label}</span></div>`,
  });
}

const homeIcon = L.divIcon({ className: "", iconSize: [0, 0], html: `<div class="map-home"></div>` });

function Recenter({ center }: { center: { lat: number; lng: number } }) {
  const map = useMap();
  return (
    <Button
      variant="glass-surface"
      size="icon"
      aria-label="Recentrer sur ma position"
      className="absolute bottom-6 right-4 z-[500] rounded-full shadow-lg"
      onClick={() => map.flyTo([center.lat, center.lng], 14)}
    >
      <Locate className="h-5 w-5" />
    </Button>
  );
}

export default function MapPage() {
  const navigate = useNavigate();
  const { address } = useLocation();
  const [params, setParams] = useSearchParams();
  const filter = params.get("cat") ?? "";
  const selectedId = params.get("shop");
  const origin = address ?? ABIDJAN;

  const { data: businesses = [], isLoading } = useQuery({
    queryKey: ["map-businesses"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("business_profiles")
        .select("id, business_name, category, logo_url, banner_url, location, latitude, longitude, delivery_fee_base, delivery_fee_per_km")
        .not("latitude", "is", null)
        .not("longitude", "is", null);
      if (error) throw error;
      return (data ?? []) as Biz[];
    },
  });

  const shops = useMemo(
    () =>
      businesses
        .filter((b) => !filter || norm(b.category).includes(filter))
        .map((b) => {
          const d = haversineKm(origin, { lat: b.latitude, lng: b.longitude });
          return { ...b, distance: d, eta: deliveryEta(d), fee: deliveryFee(d, { base: b.delivery_fee_base, perKm: b.delivery_fee_per_km }) };
        }),
    [businesses, filter, origin]
  );
  const selected = shops.find((s) => s.id === selectedId) ?? null;

  const setParam = (key: string, value: string | null) =>
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      if (value) next.set(key, value); else next.delete(key);
      return next;
    }, { replace: key === "shop" });

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-muted">
      <MapContainer center={[origin.lat, origin.lng]} zoom={13} zoomControl={false} className="h-full w-full z-0">
        <TileLayer
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution="© OpenStreetMap contributors"
        />
        <Marker position={[origin.lat, origin.lng]} icon={homeIcon} />
        {shops.map((s) => (
          <Marker
            key={s.id}
            position={[s.latitude, s.longitude]}
            icon={pinIcon(`${s.eta.min} min`, s.id === selectedId)}
            eventHandlers={{ click: () => setParam("shop", s.id) }}
          />
        ))}
        {selected && (
          <Polyline
            positions={[[origin.lat, origin.lng], [selected.latitude, selected.longitude]]}
            pathOptions={{ color: "hsl(224 76% 40%)", weight: 3, dashArray: "6 8" }}
          />
        )}
        <Recenter center={origin} />
      </MapContainer>

      {/* Top floating bar */}
      <div className="absolute top-0 inset-x-0 z-[500] p-3 space-y-2 pointer-events-none">
        <div className="glass-navigation pointer-events-auto flex items-center gap-2 rounded-2xl px-2 py-2 shadow-lg">
          <Button variant="ghost" size="icon" aria-label="Retour" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="min-w-0 flex-1">
            <div className="text-[11px] uppercase tracking-wide text-muted-foreground font-semibold">Livrer à</div>
            <div className="truncate text-sm font-medium">{address?.label ?? "Abidjan (choisis ton adresse sur l'accueil)"}</div>
          </div>
          <span className="pr-2 text-xs text-muted-foreground whitespace-nowrap">
            {isLoading ? "…" : `${shops.length} boutique${shops.length > 1 ? "s" : ""}`}
          </span>
        </div>
        <div className="pointer-events-auto flex gap-2 overflow-x-auto pb-1 scrollbar-none">
          {FILTERS.map((f) => (
            <Button
              key={f.key || "all"}
              size="sm"
              variant={filter === f.key ? "default" : "glass-surface"}
              className="rounded-full shrink-0 shadow"
              onClick={() => setParam("cat", f.key || null)}
            >
              {f.label}
            </Button>
          ))}
        </div>
      </div>

      {!isLoading && shops.length === 0 && (
        <div className="absolute inset-x-4 bottom-6 z-[500] glass-navigation rounded-2xl p-4 text-sm text-center shadow-lg">
          Aucune boutique n'a encore indiqué sa position dans cette catégorie.
        </div>
      )}

      {/* Shop preview sheet */}
      {selected && (
        <div className="absolute inset-x-3 bottom-3 z-[600] animate-in slide-in-from-bottom-6 fade-in duration-300">
          <div className="glass-navigation rounded-3xl p-4 shadow-2xl">
            <div className="flex items-start gap-3">
              <img
                src={selected.logo_url || "/placeholder.svg"}
                alt={selected.business_name}
                className="h-14 w-14 rounded-2xl object-cover bg-muted"
              />
              <div className="min-w-0 flex-1">
                <h2 className="truncate font-semibold">{selected.business_name}</h2>
                <p className="truncate text-xs text-muted-foreground">{selected.category ?? "Boutique"} · {selected.location ?? ""}</p>
                <div className="mt-2 flex flex-wrap gap-3 text-xs">
                  <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5 text-primary" />{selected.eta.min}-{selected.eta.max} min</span>
                  <span className="flex items-center gap-1"><Bike className="h-3.5 w-3.5 text-primary" />{selected.fee.toLocaleString("fr-FR")} FCFA</span>
                  <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5 text-primary" />{selected.distance.toFixed(1)} km</span>
                </div>
              </div>
              <Button variant="ghost" size="icon" aria-label="Fermer" onClick={() => setParam("shop", null)}>
                <X className="h-4 w-4" />
              </Button>
            </div>
            <Button asChild className="mt-4 w-full rounded-2xl">
              <Link to={`/business/${selected.id}`}>Voir la boutique <ChevronRight className="ml-1 h-4 w-4" /></Link>
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
