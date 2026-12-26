import { describe, expect, it } from "bun:test";
import type { StoreSettingsDto } from "@/lib/server/settings/dto";
import { deliverySummary, paymentSummary } from "./store-copy";

const base: StoreSettingsDto = {
  deliveryFee: 15_000,
  freeDeliveryThreshold: 1_000_000,
  deliveryArea: "Addis Ababa",
  deliveryEstimate: null,
  cashOnDeliveryEnabled: true,
  bankTransferEnabled: true,
  bankTransferInstructions: "x",
  contactPhone: null,
  contactEmail: null,
  lowStockThreshold: 3,
  stockRedBelow: 3,
  stockOrangeBelow: 10,
  stockYellowBelow: 15,
};

describe("storefront copy from settings", () => {
  it("describes delivery from the settings only", () => {
    expect(deliverySummary(base)).toBe("Delivery in Addis Ababa: ETB 150, free from ETB 10,000");
    expect(deliverySummary({ ...base, deliveryFee: 0 })).toBe("Delivery in Addis Ababa: free");
  });

  it("lists the payment methods that are on", () => {
    expect(paymentSummary(base)).toBe("Pay on delivery or by bank transfer");
    expect(paymentSummary({ ...base, bankTransferEnabled: false })).toBe("Pay on delivery");
    expect(paymentSummary({ ...base, cashOnDeliveryEnabled: false })).toBe("Pay by bank transfer");
  });
});
