import type { PrismaClient } from "@/prisma/generated/client";
import { badRequest } from "@/lib/server/errors";
import type { StoreSettingsDto } from "./dto";
import type { UpdateStoreSettingsDto } from "./schema";
import { deliveryFeeFor } from "@/lib/util/delivery";

export { deliveryFeeFor };

type Db = Pick<PrismaClient, "storeSettings">;

const SETTINGS_ID = 1;

export function toStoreSettingsDto(row: {
  deliveryFee: number;
  freeDeliveryThreshold: number | null;
  deliveryArea: string;
  deliveryEstimate: string | null;
  cashOnDeliveryEnabled: boolean;
  bankTransferEnabled: boolean;
  bankTransferInstructions: string | null;
  contactPhone: string | null;
  contactEmail: string | null;
  lowStockThreshold: number;
  stockRedBelow: number;
  stockOrangeBelow: number;
  stockYellowBelow: number;
}): StoreSettingsDto {
  return {
    deliveryFee: row.deliveryFee,
    freeDeliveryThreshold: row.freeDeliveryThreshold,
    deliveryArea: row.deliveryArea,
    deliveryEstimate: row.deliveryEstimate,
    cashOnDeliveryEnabled: row.cashOnDeliveryEnabled,
    // Bank transfer without instructions would leave a shopper with nowhere to pay.
    bankTransferEnabled: row.bankTransferEnabled && Boolean(row.bankTransferInstructions),
    bankTransferInstructions: row.bankTransferInstructions,
    contactPhone: row.contactPhone,
    contactEmail: row.contactEmail,
    lowStockThreshold: row.lowStockThreshold,
    stockRedBelow: row.stockRedBelow,
    stockOrangeBelow: row.stockOrangeBelow,
    stockYellowBelow: row.stockYellowBelow,
  };
}

/** The one settings row, created with defaults the first time it's read. */
export async function getStoreSettings(prisma: Db): Promise<StoreSettingsDto> {
  const row = await prisma.storeSettings.upsert({
    where: { id: SETTINGS_ID },
    update: {},
    create: { id: SETTINGS_ID },
  });
  return toStoreSettingsDto(row);
}

export async function updateStoreSettings(
  prisma: Db,
  data: UpdateStoreSettingsDto,
): Promise<StoreSettingsDto> {
  if (data.bankTransferEnabled && !data.bankTransferInstructions) {
    throw badRequest("Add bank transfer instructions before turning bank transfer on");
  }
  if (!data.cashOnDeliveryEnabled && !data.bankTransferEnabled) {
    throw badRequest("Keep at least one payment method on");
  }
  if (data.stockRedBelow > data.stockOrangeBelow || data.stockOrangeBelow > data.stockYellowBelow) {
    throw badRequest("Stock colours must go up: red, then orange, then yellow");
  }
  const row = await prisma.storeSettings.upsert({
    where: { id: SETTINGS_ID },
    update: data,
    create: { id: SETTINGS_ID, ...data },
  });
  return toStoreSettingsDto(row);
}

/** Raw values for the admin settings form (bank transfer shows as set, even without instructions). */
export async function getStoreSettingsForAdmin(prisma: Db): Promise<StoreSettingsDto> {
  const row = await prisma.storeSettings.upsert({
    where: { id: SETTINGS_ID },
    update: {},
    create: { id: SETTINGS_ID },
  });
  return { ...toStoreSettingsDto(row), bankTransferEnabled: row.bankTransferEnabled };
}
