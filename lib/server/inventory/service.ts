import type { Prisma, PrismaClient, StockReason } from "@/prisma/generated/client";
import { badRequest, conflict, notFound } from "@/lib/server/errors";
import type { AdjustStockDto, ListInventoryQuery, StockFilter } from "./schema";

type Tx = Pick<PrismaClient, "itemVariant" | "stockMovement">;

export const INVENTORY_PAGE_SIZE = 50;

export type StockMovementInput = {
  variantId: string;
  change: number;
  reason: StockReason;
  orderId?: string | null;
  orderNumber?: string | null;
  note?: string | null;
  actor?: string | null;
};

/**
 * Writes the ledger row for a stock change that already happened in the same
 * transaction. Reads the variant back for `stockAfter`; the row is locked by
 * the update, so the value is the one this change produced.
 */
export async function recordStockMovement(tx: Tx, input: StockMovementInput): Promise<number> {
  const variant = await tx.itemVariant.findUnique({ where: { id: input.variantId }, select: { stockQuantity: true } });
  if (!variant) return 0;
  await tx.stockMovement.create({
    data: {
      variantId: input.variantId,
      change: input.change,
      stockAfter: variant.stockQuantity,
      reason: input.reason,
      orderId: input.orderId ?? null,
      orderNumber: input.orderNumber ?? null,
      note: input.note ?? null,
      actor: input.actor ?? null,
    },
  });
  return variant.stockQuantity;
}

export type InventoryRow = {
  variantId: string;
  itemId: string;
  brand: string;
  name: string;
  color: string;
  price: number;
  stock: number;
  isDemo: boolean;
  lastChangeAt: string | null;
};

export type StockMovementDto = {
  id: string;
  variantId: string;
  label: string;
  change: number;
  stockAfter: number;
  reason: StockReason;
  orderId: string | null;
  orderNumber: string | null;
  note: string | null;
  actor: string | null;
  createdAt: string;
};

function filterWhere(filter: StockFilter | undefined, threshold: number): Prisma.ItemVariantWhereInput {
  if (filter === "out") return { stockQuantity: { lte: 0 } };
  if (filter === "low") return { stockQuantity: { gt: 0, lte: threshold } };
  return {};
}

export async function listInventory(
  prisma: PrismaClient,
  query: ListInventoryQuery,
  threshold: number,
): Promise<{
  rows: InventoryRow[];
  totalCount: number;
  page: number;
  pageSize: number;
  counts: { all: number; low: number; out: number; units: number };
}> {
  const page = query.page ?? 1;
  const where: Prisma.ItemVariantWhereInput = { ...filterWhere(query.filter, threshold) };
  if (query.q) {
    const contains = { contains: query.q, mode: "insensitive" as const };
    where.OR = [{ name: contains }, { color: contains }, { item: { brand: contains } }];
  }

  const [totalCount, rows, all, low, out, units] = await Promise.all([
    prisma.itemVariant.count({ where }),
    prisma.itemVariant.findMany({
      where,
      orderBy: [{ stockQuantity: "asc" }, { item: { brand: "asc" } }, { name: "asc" }],
      take: INVENTORY_PAGE_SIZE,
      skip: (page - 1) * INVENTORY_PAGE_SIZE,
      select: {
        id: true,
        itemId: true,
        name: true,
        color: true,
        price: true,
        stockQuantity: true,
        item: { select: { brand: true, isDemo: true } },
        stockMovements: { orderBy: { createdAt: "desc" }, take: 1, select: { createdAt: true } },
      },
    }),
    prisma.itemVariant.count(),
    prisma.itemVariant.count({ where: filterWhere("low", threshold) }),
    prisma.itemVariant.count({ where: filterWhere("out", threshold) }),
    prisma.itemVariant.aggregate({ where: { stockQuantity: { gt: 0 } }, _sum: { stockQuantity: true } }),
  ]);

  return {
    totalCount,
    page,
    pageSize: INVENTORY_PAGE_SIZE,
    counts: { all, low, out, units: units._sum.stockQuantity ?? 0 },
    rows: rows.map((v) => ({
      variantId: v.id,
      itemId: v.itemId,
      brand: v.item.brand,
      name: v.name,
      color: v.color,
      price: v.price,
      stock: v.stockQuantity,
      isDemo: v.item.isDemo,
      lastChangeAt: v.stockMovements[0]?.createdAt.toISOString() ?? null,
    })),
  };
}

export async function listStockMovements(
  prisma: PrismaClient,
  options: { variantId?: string; limit?: number } = {},
): Promise<StockMovementDto[]> {
  const rows = await prisma.stockMovement.findMany({
    where: options.variantId ? { variantId: options.variantId } : {},
    orderBy: { createdAt: "desc" },
    take: options.limit ?? 30,
    include: { variant: { select: { name: true, color: true, item: { select: { brand: true } } } } },
  });
  return rows.map((m) => ({
    id: m.id,
    variantId: m.variantId,
    label: `${m.variant.item.brand} · ${m.variant.name} · ${m.variant.color}`,
    change: m.change,
    stockAfter: m.stockAfter,
    reason: m.reason,
    orderId: m.orderId,
    orderNumber: m.orderNumber,
    note: m.note,
    actor: m.actor,
    createdAt: m.createdAt.toISOString(),
  }));
}

/**
 * Staff stock change. "add" is a relative change that can't take stock below
 * zero (so it can't race an order into a negative count); "set" replaces the
 * count after a physical count. Both are logged with who made them.
 */
export async function adjustStock(
  prisma: PrismaClient,
  variantId: string,
  input: AdjustStockDto,
  actor: string,
): Promise<{ variantId: string; itemId: string; stock: number }> {
  return prisma.$transaction(async (tx) => {
    const variant = await tx.itemVariant.findUnique({
      where: { id: variantId },
      select: { id: true, itemId: true, stockQuantity: true },
    });
    if (!variant) throw notFound("Variant not found");

    let change: number;
    if (input.mode === "set") {
      change = input.amount - variant.stockQuantity;
      if (change === 0) return { variantId, itemId: variant.itemId, stock: variant.stockQuantity };
      const { count } = await tx.itemVariant.updateMany({
        where: { id: variantId, stockQuantity: variant.stockQuantity },
        data: { stockQuantity: input.amount },
      });
      if (count === 0) throw conflict("Stock changed while you were editing it. Reload and try again.");
    } else {
      change = input.amount;
      const { count } = await tx.itemVariant.updateMany({
        where: { id: variantId, ...(change < 0 ? { stockQuantity: { gte: -change } } : {}) },
        data: { stockQuantity: { increment: change } },
      });
      if (count === 0) throw badRequest("That would take stock below 0");
    }

    const stock = await recordStockMovement(tx, {
      variantId,
      change,
      reason: "ADJUSTMENT",
      note: input.note,
      actor,
    });
    return { variantId, itemId: variant.itemId, stock };
  });
}
