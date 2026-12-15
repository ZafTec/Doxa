export type StoreSettingsDto = {
  deliveryFee: number;
  freeDeliveryThreshold: number | null;
  deliveryArea: string;
  deliveryEstimate: string | null;
  cashOnDeliveryEnabled: boolean;
  /** True only when switched on AND instructions exist. */
  bankTransferEnabled: boolean;
  bankTransferInstructions: string | null;
  contactPhone: string | null;
  contactEmail: string | null;
  returnsPolicy: string | null;
};
