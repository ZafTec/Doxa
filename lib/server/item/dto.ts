// Public wire contracts for the item endpoints. Dates are ISO strings: these
// shapes are what crosses the network (and Next's data cache), so they match
// `lib/api/endpoints/types.ts` exactly.

export interface CategoryDto {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export interface ItemAssetDto {
  url: string;
}

export interface ItemListVariantDto {
  id: string;
  itemId: string;
  color: string;
  stockQuantity: number;
  price: number;
  description: string;
  name: string;
  assets: ItemAssetDto[];
}

export interface ItemListDto {
  id: string;
  categoryId: string;
  brand: string;
  description: string;
  isDemo: boolean;
  category: CategoryDto;
  itemVariants: ItemListVariantDto[];
  createdAt: string;
  updatedAt: string;
}

export interface ItemDetailsVariantDto {
  id: string;
  color: string;
  stockQuantity: number;
  price: number;
  name: string;
  description: string;
  assets: string[];
}

export interface ItemDetailsDto {
  id: string;
  brand: string;
  description: string;
  isDemo: boolean;
  category: CategoryDto;
  variants: ItemDetailsVariantDto[];
}

export interface PaginatedData<T> {
  data: T[];
  metadata: {
    pageNumber: number;
    pageSize: number;
    totalCount: number;
  };
}
