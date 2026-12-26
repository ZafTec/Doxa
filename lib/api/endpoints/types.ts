/**
 * Backend-shaped domain types. Mirrors `prisma/schema.prisma` and the
 * response shapes returned by the route handlers in `app/api/`.
 *
 * IMPORTANT - Item vs ItemVariant:
 *   Item is the wrapper (brand, top-level description, category). Variants
 *   carry the user-pickable axes: color, price, stock, plus their own
 *   marketing name + description, plus assets (image URLs).
 *
 *   List and PDP reads use explicit endpoint contracts. Variant-specific
 *   fields and assets stay on their owning variant.
 */

export type ISODateString = string;

export type Category = {
  id: string;
  name: string;
  createdAt: ISODateString;
  updatedAt: ISODateString;
};

export type ItemVariant = {
  id: string;
  itemId: string;
  color: string;
  stockQuantity: number;
  /** Minor units (e.g. cents). Never floats. */
  price: number;
  name: string;
  description: string;
  /** Asset shape included by the item list endpoint. */
  assets: Array<{ url: string }>;
};

export type ItemDetailsVariant = {
  id: string;
  color: string;
  stockQuantity: number;
  /** Minor units (e.g. cents). Never floats. */
  price: number;
  name: string;
  description: string;
  assets: string[];
};

export type Asset = {
  id: string;
  /** Object-storage key. Null for legacy externally-hosted assets. */
  key: string | null;
  url: string;
  originalName: string | null;
  contentType: string | null;
  size: number | null;
  etag: string | null;
  position: number;
  itemVariantId: string;
  createdAt: ISODateString;
};

export type Item = {
  id: string;
  brand: string;
  description: string;
  /** Demo catalog entry (stock photo, placeholder brand). */
  isDemo: boolean;
  categoryId: string;
  createdAt: ISODateString;
  updatedAt: ISODateString;
};

/** Response shape returned by `GET /item`. */
export type ItemListItem = Item & {
  category: Category;
  itemVariants: ItemVariant[];
};

/** Response shape returned by `GET /item/:id`. */
export type ItemDetails = {
  id: string;
  brand: string;
  description: string;
  isDemo: boolean;
  category: Category;
  variants: ItemDetailsVariant[];
};

/**
 * Pagination envelope returned by the item list endpoint.
 * `pageNumber` is 0-indexed on the backend.
 */
export type Paginated<T> = {
  data: T[];
  metadata: {
    pageNumber: number;
    pageSize: number;
    totalCount: number;
  };
};

export type ItemListQuery = {
  /** Comma-separated category names; backend treats as `IN` array. */
  category?: string[];
  /** Comma-separated brand names; backend treats as `IN` array. */
  brand?: string[];
  /** Free-text search. */
  q?: string;
  /** 0-indexed page number; backend default 0. */
  pageNumber?: number;
  /** Backend default 10. */
  pageSize?: number;
};

export type CreateItemPayload = {
  brand: string;
  categoryId: string;
  description: string;
};

export type CreateItemVariantPayload = {
  itemId: string;
  name?: string;
  description?: string;
  color: string;
  price: number;
  stockQuantity: number;
};

export type UpdateItemPayload = Partial<CreateItemPayload> & { isDemo?: boolean };

export type UpdateItemVariantPayload = Partial<Omit<CreateItemVariantPayload, "itemId">>;

/**
 * Response shape of `POST /item/createItemVariant` - the raw Prisma row,
 * with no `assets` relation loaded (unlike `ItemVariant`, which is the
 * list-endpoint shape and always includes it).
 */
export type CreatedItemVariant = {
  id: string;
  itemId: string;
  color: string;
  stockQuantity: number;
  price: number;
  description: string;
  name: string;
};

export const ALLOWED_ASSET_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
] as const;

export type AssetImageType = (typeof ALLOWED_ASSET_IMAGE_TYPES)[number];

export const MAX_ASSET_IMAGE_SIZE = 10 * 1024 * 1024;
export const MAX_ASSETS_PER_VARIANT = 8;

export type PresignAssetUploadPayload = {
  itemVariantId: string;
  fileName: string;
  contentType: AssetImageType;
  size: number;
  sha256?: string;
};

export type PresignAssetUploadTicket = {
  key: string;
  /** "s3": PUT to uploadUrl. "vercel-blob": upload with clientToken via @vercel/blob/client. */
  provider: "s3" | "vercel-blob";
  clientToken?: string;
  uploadUrl: string;
  expiresIn: number;
  headers: Record<string, string>;
};

export type CompleteAssetUploadPayload = {
  itemVariantId: string;
  key: string;
  originalName: string;
  expectedContentType: AssetImageType;
  expectedSize: number;
  sha256?: string;
};

export type ImportAssetFromUrlPayload = {
  itemVariantId: string;
  url: string;
};

export type CreateCategoryPayload = {
  name: string;
};

export type AdminRole = "SUPER_ADMIN" | "EDITOR";

export type AdminUser = {
  id: string;
  email: string;
  name: string | null;
  role: AdminRole;
  lastLoginAt: ISODateString | null;
  /** Seeded bootstrap admin - can never be role-changed or removed. */
  isProtected: boolean;
  /** Can sign in with email + password. */
  hasPassword: boolean;
  /** Has signed in with Google at least once. */
  hasGoogle: boolean;
  createdAt: ISODateString;
  updatedAt: ISODateString;
};

export type CurrentAdmin = {
  id: string;
  email: string;
  name: string | null;
  role: AdminRole;
  hasPassword: boolean;
};

export type CreateAdminUserPayload = {
  email: string;
  name?: string;
  role: AdminRole;
  password?: string;
};

export type UpdateAdminUserRolePayload = {
  role: AdminRole;
};
