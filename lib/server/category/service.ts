import type { PrismaClient } from "@/prisma/generated/client";
import type { CategoryDto } from "@/lib/server/item/dto";
import { toCategoryDto } from "@/lib/server/item/mapper";
import { badRequest, conflict, notFound } from "@/lib/server/errors";
import type { CreateCategoryDto } from "./schema";

type Db = Pick<PrismaClient, "category" | "item">;

export async function listCategories(prisma: Db): Promise<CategoryDto[]> {
  const rows = await prisma.category.findMany({ orderBy: { name: "asc" } });
  return rows.map(toCategoryDto);
}

async function assertNameFree(prisma: Db, name: string, exceptId?: string) {
  const clash = await prisma.category.findFirst({
    where: { name: { equals: name, mode: "insensitive" }, ...(exceptId ? { NOT: { id: exceptId } } : {}) },
  });
  if (clash) throw conflict(`A category named "${clash.name}" already exists`);
}

export async function createCategory(prisma: Db, data: CreateCategoryDto): Promise<CategoryDto> {
  await assertNameFree(prisma, data.name);
  return toCategoryDto(await prisma.category.create({ data }));
}

export async function updateCategory(prisma: Db, id: string, data: CreateCategoryDto): Promise<CategoryDto> {
  const category = await prisma.category.findUnique({ where: { id } });
  if (!category) throw notFound("Category not found");
  await assertNameFree(prisma, data.name, id);
  return toCategoryDto(
    await prisma.category.update({ where: { id }, data: { name: data.name, updatedAt: new Date() } }),
  );
}

/** Only empty categories can go, so no item is left without one. */
export async function deleteCategory(prisma: Db, id: string): Promise<void> {
  const category = await prisma.category.findUnique({ where: { id } });
  if (!category) throw notFound("Category not found");
  const items = await prisma.item.count({ where: { categoryId: id } });
  if (items > 0) throw badRequest(`Move or delete its ${items} item${items === 1 ? "" : "s"} first`);
  await prisma.category.delete({ where: { id } });
}

/** Categories with how many items each has, for the collections page. */
export async function listCategoriesWithCounts(prisma: Db) {
  const rows = await prisma.category.findMany({
    orderBy: { name: "asc" },
    include: {
      _count: { select: { items: true } },
      items: {
        take: 1,
        orderBy: { createdAt: "desc" },
        select: {
          itemVariants: {
            take: 1,
            select: { assets: { take: 1, orderBy: { position: "asc" }, select: { url: true } } },
          },
        },
      },
    },
  });
  return rows.map((c) => ({
    ...toCategoryDto(c),
    itemCount: c._count.items,
    coverImage: c.items[0]?.itemVariants[0]?.assets[0]?.url ?? null,
  }));
}
