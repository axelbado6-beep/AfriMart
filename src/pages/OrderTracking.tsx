import { Link, useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { MapContainer, TileLayer, Marker, Polyline } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { ArrowLeft, Check, MessageCircle, Clock, XCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { useLocation, haversineKm } from "@/contexts/LocationContext";
import { TRACKING_STEPS, deliveryEta, trackingStepIndex } from "@/lib/delivery";
import { cn } from "@/lib/utils";

const dot = (cls: string) => L.divIcon({ className: "", iconSize: [0, 0], html: `<div class="${cls}"></div>` });

export default function OrderTracking() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const { address } = useLocation();

  const { data: order, isLoading, isError } = useQuery({
    queryKey: ["order-tracking", orderId],
    enabled: !!orderId,
    refetchInterval: 15000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("orders")
        .select("id, status, quantity, total_price, currency, created_at, updated_at, products (name, images), business_profiles (id, business_name, logo_url, latitude, longitude)")
        .eq("id", orderId!)
        .maybeSingle();
      if (error) throw error;
      return data as any;
    },
  });

  if (isLoading) {
    return <DashboardLayout><div className="h-96 animate-pulse rounded-2xl bg-muted" /></DashboardLayout>;
  }
  if (isError || !order) {
    return (
      <DashboardLayout>
        <div className="py-16 text-center space-y-4">
          <p className="text-muted-foreground">Commande introuvable.</p>
          <Button asChild variant="outline"><Link to="/orders">Mes commandes</Link></Button>
        </div>
      </DashboardLayout>
    );
  }

  const step = trackingStepIndex(order.status);
  const biz = order.business_profiles;
  const shop = biz?.latitude != null && biz?.longitude != null ? { lat: biz.latitude, lng: biz.longitude } : null;
  const distance = shop && address ? haversineKm(shop, address) : null;
  const eta = deliveryEta(distance ?? 3);
  const elapsed = Math.floor((Date.now() - new Date(order.created_at).getTime()) / 60000);
  const remaining = Math.max(0, eta.max - elapsed);
  const courier = shop && address && step === 2 ? { lat: (shop.lat + address.lat) / 2, lng: (shop.lng + address.lng) / 2 } : null;

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-2xl space-y-5">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" aria-label="Retour" onClick={() => navigate(-1)}><ArrowLeft className="h-5 w-5" /></Button>
          <div>
            <h1 className="text-xl font-bold">Suivi de commande</h1>
            <p className="text-sm text-muted-foreground">{order.products?.name} · {biz?.business_name}</p>
          </div>
        </div>

        {step === -1 ? (
          <div className="flex items-center gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-4 text-destructive">
            <XCircle className="h-5 w-5" /> Cette commande a été annulée.
          </div>
        ) : (
          <div className="rounded-3xl border bg-card p-5 shadow-sm space-y-5">
            <div className="flex items-end justify-between">
              <div>
                <p className="text-xs uppercase tracking-wide text-muted-foreground font-semibold">
                  {step === 3 ? "Livrée" : "Arrivée estimée"}
                </p>
                <p className="text-3xl font-bold">
                  {step === 3 ? "Bon appétit !" : remaining > 0 ? `${remaining} min` : "D'un instant à l'autre"}
                </p>
              </div>
              <Clock className="h-8 w-8 text-primary/60" />
            </div>

            <ol className="relative grid grid-cols-4 gap-2">
              <div className="absolute left-[12.5%] right-[12.5%] top-4 h-1 rounded-full bg-muted" />
              <div
                className="absolute left-[12.5%] top-4 h-1 rounded-full bg-primary transition-all duration-700"
                style={{ width: `${(step / 3) * 75}%` }}
              />
              {TRACKING_STEPS.map((s, i) => (
                <li key={s.key} className="relative flex flex-col items-center gap-2 text-center">
                  <span
                    className={cn(
                      "flex h-9 w-9 items-center justify-center rounded-full border-2 bg-background text-xs font-bold transition-colors",
                      i < step && "border-primary bg-primary text-primary-foreground",
                      i === step && "border-primary text-primary animate-pulse",
                      i > step && "border-muted text-muted-foreground"
                    )}
                  >
                    {i < step || step === 3 ? <Check className="h-4 w-4" /> : i + 1}
                  </span>
                  <span className={cn("text-xs", i <= step ? "font-semibold" : "text-muted-foreground")}>{s.label}</span>
                </li>
              ))}
            </ol>
          </div>
        )}

        {shop && address ? (
          <div className="h-64 overflow-hidden rounded-3xl border">
            <MapContainer bounds={[[shop.lat, shop.lng], [address.lat, address.lng]]} boundsOptions={{ padding: [40, 40] }} zoomControl={false} className="h-full w-full z-0">
              <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="© OpenStreetMap contributors" />
              <Polyline positions={[[shop.lat, shop.lng], [address.lat, address.lng]]} pathOptions={{ color: "hsl(224 76% 40%)", weight: 3, dashArray: "6 8" }} />
              <Marker position={[shop.lat, shop.lng]} icon={dot("map-shop")} />
              <Marker position={[address.lat, address.lng]} icon={dot("map-home")} />
              {courier && <Marker position={[courier.lat, courier.lng]} icon={dot("map-courier")} />}
            </MapContainer>
          </div>
        ) : (
          <p className="rounded-2xl bg-muted p-4 text-sm text-muted-foreground">
            La carte apparaîtra quand la boutique et ton adresse de livraison seront localisées.
          </p>
        )}

        <Button asChild variant="outline" className="w-full rounded-2xl">
          <Link to="/messages"><MessageCircle className="mr-2 h-4 w-4" />Contacter le vendeur</Link>
        </Button>
      </div>
    </DashboardLayout>
  );
}
