import { describe, it, expect } from "vitest";
import { deliveryFee, deliveryEta, trackingStepIndex } from "./delivery";

describe("delivery", () => {
  it("charges base plus per started km", () => {
    expect(deliveryFee(2.3)).toBe(800);
    expect(deliveryFee(3, { base: 1000, perKm: 200 })).toBe(1600);
  });
  it("estimates a 10 minute window", () => {
    expect(deliveryEta(5)).toEqual({ min: 35, max: 45 });
  });
  it("maps statuses to steps", () => {
    expect(trackingStepIndex("confirmed")).toBe(1);
    expect(trackingStepIndex("cancelled")).toBe(-1);
  });
});
