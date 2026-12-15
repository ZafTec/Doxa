import type { Prisma } from "@/prisma/generated/client";
import type { ItemGetPayload } from "@/prisma/generated/models/Item";
import type { CategoryDto, ItemDetailsDto, ItemListDto } from "./dto";

export const itemRelations = {
  category: true,
  itemVariants: {
    orderBy: { price: "asc" },
    include: { assets: { orderBy: { position: "asc" }, select: { url: true } } },
  },
} satisfies Prisma.ItemInclude;

export type ItemWithRelations = ItemGetPayload<{
  include: typeof itemRelations;
}>;

export function toCategoryDto(category: ItemWithRelations["category"]): CategoryDto {
  return {
    id: category.id,
    name: category.name,
    createdAt: category.createdAt.toISOString(),
    updatedAt: category.updatedAt.toISOString(),
  };
}

export function toItemListDto(item: ItemWithRelations): ItemListDto {
  return {
    id: item.id,
    categoryId: item.categoryId,
    brand: item.brand,
    description: item.description,
    isDemo: item.isDemo,
    category: toCategoryDto(item.category),
    itemVariants: item.itemVariants.map((variant) => ({
      id: variant.id,
      itemId: variant.itemId,
      color: variant.color,
      stockQuantity: variant.stockQuantity,
      price: variant.price,
      description: variant.description,
      name: variant.name,
      assets: variant.assets.map((asset) => ({ url: asset.url })),
    })),
    createdAt: item.createdAt.toISOString(),
    updatedAt: item.updatedAt.toISOString(),
  };
}

export function toItemDetailsDto(item: ItemWithRelations): ItemDetailsDto {
  return {
    id: item.id,
    brand: item.brand,
    description: item.description,
    isDemo: item.isDemo,
    category: toCategoryDto(item.category),
    variants: item.itemVariants.map((variant) => ({
      id: variant.id,
      color: variant.color,
      stockQuantity: variant.stockQuantity,
      price: variant.price,
      name: variant.name,
      description: variant.description,
      assets: variant.assets.map((asset) => asset.url),
    })),
  };
}
