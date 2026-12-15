import type { Prisma, PrismaClient } from "@/prisma/generated/client";
import { badRequest, notFound } from "@/lib/server/errors";
import type {
  CreateItemDto,
  CreateItemVariantDto,
  ItemQueryDto,
  UpdateItemDto,
  UpdateItemVariantDto,
} from "./schema";
import type { ItemDetailsDto, ItemListDto, PaginatedData } from "./dto";
import { itemRelations, toItemDetailsDto, toItemListDto } from "./mapper";
import { recordStockMovement } from "@/lib/server/inventory/service";

type Db = Pick<PrismaClient, "item" | "itemVariant" | "category" | "$transaction">;

const DEFAULT_PAGE_SIZE = 10;

export function buildItemFilters(filters: ItemQueryDto): Prisma.ItemWhereInput {
  const where: Prisma.ItemWhereInput = {};
  if (filters.brand?.length) {
    where.brand = { in: filters.brand };
  }
  if (filters.category?.length) {
    where.category = { name: { in: filters.category } };
  }
  if (filters.q) {
    const contains = { contains: filters.q, mode: "insensitive" as const };
    where.OR = [
      { brand: contains },
      { description: contains },
      { itemVariants: { some: { OR: [{ name: contains }, { color: contains }] } } },
    ];
  }
  return where;
}

export async function listItems(
  prisma: Db,
  query: ItemQueryDto,
): Promise<PaginatedData<ItemListDto>> {
  const pageNumber = query.pageNumber ?? 0;
  const pageSize = query.pageSize ?? DEFAULT_PAGE_SIZE;
  const where = buildItemFilters(query);

  const [totalCount, rows] = await Promise.all([
    prisma.item.count({ where }),
    prisma.item.findMany({
      where,
      take: pageSize,
      skip: pageSize * pageNumber,
      orderBy: [{ isDemo: "asc" }, { createdAt: "desc" }],
      include: itemRelations,
    }),
  ]);

  return {
    data: rows.map(toItemListDto),
    metadata: { pageNumber, pageSize, totalCount },
  };
}

/** Null when the item doesn't exist. */
export async function findItemDetails(prisma: Db, id: string): Promise<ItemDetailsDto | null> {
  const item = await prisma.item.findUnique({ where: { id }, include: itemRelations });
  return item ? toItemDetailsDto(item) : null;
}

export async function getItemDetails(prisma: Db, id: string): Promise<ItemDetailsDto> {
  const details = await findItemDetails(prisma, id);
  if (!details) throw notFound("Item not found");
  return details;
}

export async function createItem(prisma: Db, item: CreateItemDto) {
  const category = await prisma.category.findUnique({ where: { id: item.categoryId } });
  if (!category) throw badRequest("Category not found");

  return prisma.item.create({ data: item });
}

export async function createItemVariant(prisma: Db, variant: CreateItemVariantDto) {
  const item = await prisma.item.findUnique({ where: { id: variant.itemId } });
  if (!item) throw notFound("Item not found");

  return prisma.itemVariant.create({ data: variant });
}

export async function updateItem(prisma: Db, id: string, data: UpdateItemDto) {
  const item = await prisma.item.findUnique({ where: { id } });
  if (!item) throw notFound("Item not found");
  if (data.categoryId) {
    const category = await prisma.category.findUnique({ where: { id: data.categoryId } });
    if (!category) throw badRequest("Category not found");
  }
  return prisma.item.update({ where: { id }, data: { ...data, updatedAt: new Date() } });
}

/**
 * Deletes an item with its variants and their images. Past orders keep their
 * line snapshots (OrderItem.variantId becomes null). Returns the storage keys
 * of uploaded images so the caller can remove the objects too.
 */
export async function deleteItem(prisma: Db, id: string): Promise<string[]> {
  const item = await prisma.item.findUnique({
    where: { id },
    include: { itemVariants: { include: { assets: { select: { key: true } } } } },
  });
  if (!item) throw notFound("Item not found");
  const keys = item.itemVariants.flatMap((v) => v.assets.map((a) => a.key)).filter((k): k is string => !!k);
  await prisma.$transaction([
    prisma.itemVariant.deleteMany({ where: { itemId: id } }),
    prisma.item.delete({ where: { id } }),
  ]);
  return keys;
}

/**
 * Edits a variant. A stock change made here is logged as an EDIT movement in
 * the same transaction, so the inventory history never has gaps.
 */
export async function updateItemVariant(
  prisma: PrismaClient,
  id: string,
  data: UpdateItemVariantDto,
  actor?: string,
) {
  return prisma.$transaction(async (tx) => {
    const variant = await tx.itemVariant.findUnique({ where: { id } });
    if (!variant) throw notFound("Variant not found");
    const updated = await tx.itemVariant.update({ where: { id }, data });
    const change = updated.stockQuantity - variant.stockQuantity;
    if (data.stockQuantity !== undefined && change !== 0) {
      await recordStockMovement(tx, { variantId: id, change, reason: "EDIT", actor });
    }
    return updated;
  });
}

/** Same contract as deleteItem, for one variant. */
export async function deleteItemVariant(prisma: Db, id: string): Promise<{ itemId: string; keys: string[] }> {
  const variant = await prisma.itemVariant.findUnique({
    where: { id },
    include: { assets: { select: { key: true } } },
  });
  if (!variant) throw notFound("Variant not found");
  await prisma.itemVariant.delete({ where: { id } });
  return { itemId: variant.itemId, keys: variant.assets.map((a) => a.key).filter((k): k is string => !!k) };
}
