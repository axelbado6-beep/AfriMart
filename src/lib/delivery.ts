export type FeeConfig = { base?: number | null; perKm?: number | null };

/** Delivery fee in XOF: base + per-km rate for each started kilometre. */
export function deliveryFee(distanceKm: number, cfg: FeeConfig = {}) {
  const base = cfg.base ?? 500;
  const perKm = cfg.perKm ?? 100;
  return Math.round(base + perKm * Math.ceil(Math.max(0, distanceKm)));
}

/** Estimated delivery window in minutes: 15 min preparation + ~4 min per km, 10 min range. */
export function deliveryEta(distanceKm: number) {
  const min = Math.round(15 + Math.max(0, distanceKm) * 4);
  return { min, max: min + 10 };
}

export const TRACKING_STEPS = [
  { key: "pending", label: "Reçue" },
  { key: "processing", label: "En préparation" },
  { key: "shipped", label: "Coursier en route" },
  { key: "delivered", label: "Livrée" },
] as const;

/** Index of the reached tracking step for an order status; -1 when cancelled. */
export function trackingStepIndex(status: string) {
  switch (status) {
    case "pending": return 0;
    case "confirmed":
    case "processing": return 1;
    case "shipped": return 2;
    case "delivered": return 3;
    default: return -1;
  }
}
