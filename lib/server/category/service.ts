import type { PrismaClient } from "@/prisma/generated/client";
import type { CategoryDto } from "@/lib/server/item/dto";
import { toCategoryDto } from "@/lib/server/item/mapper";
import type { CreateCategoryDto } from "./schema";

type Db = Pick<PrismaClient, "category">;

export async function listCategories(prisma: Db): Promise<CategoryDto[]> {
  const rows = await prisma.category.findMany({ orderBy: { name: "asc" } });
  return rows.map(toCategoryDto);
}

export async function createCategory(prisma: Db, data: CreateCategoryDto): Promise<CategoryDto> {
  return toCategoryDto(await prisma.category.create({ data }));
}
