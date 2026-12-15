import type { Prisma, PrismaClient } from "@/prisma/generated/client";
import { badRequest, notFound } from "@/lib/server/errors";
import type { CreateItemDto, CreateItemVariantDto, ItemQueryDto } from "./schema";
import type { ItemDetailsDto, ItemListDto, PaginatedData } from "./dto";
import { itemRelations, toItemDetailsDto, toItemListDto } from "./mapper";

type Db = Pick<PrismaClient, "item" | "itemVariant" | "category">;

const DEFAULT_PAGE_SIZE = 10;

export function buildItemFilters(filters: ItemQueryDto): Prisma.ItemWhereInput {
  const where: Prisma.ItemWhereInput = {};
  if (filters.brand?.length) {
    where.brand = { in: filters.brand };
  }
  if (filters.category?.length) {
    where.category = { name: { in: filters.category } };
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
      orderBy: { createdAt: "asc" },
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
