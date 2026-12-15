import { api } from "../client";
import type {
  CreateItemPayload,
  CreateItemVariantPayload,
  CreatedItemVariant,
  Item,
  UpdateItemPayload,
  UpdateItemVariantPayload,
} from "./types";

export const itemsClientApi = {
  create: (payload: CreateItemPayload) => api.post<Item>("/item/create", payload),

  update: (id: string, payload: UpdateItemPayload) => api.patch<Item>(`/item/${id}`, payload),

  remove: (id: string) => api.delete<void>(`/item/${id}`),

  createVariant: (payload: CreateItemVariantPayload) =>
    api.post<CreatedItemVariant>("/item/createItemVariant", payload),

  updateVariant: (id: string, payload: UpdateItemVariantPayload) =>
    api.patch<CreatedItemVariant>(`/item/variant/${id}`, payload),

  removeVariant: (id: string) => api.delete<void>(`/item/variant/${id}`),
};
