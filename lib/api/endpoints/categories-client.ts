import { api } from "../client";
import type { Category, CreateCategoryPayload } from "./types";

export const categoriesClientApi = {
  create: (payload: CreateCategoryPayload) =>
    api.post<Category>("/category/create", payload),

  update: (id: string, payload: CreateCategoryPayload) =>
    api.patch<Category>(`/category/${id}`, payload),

  remove: (id: string) => api.delete<void>(`/category/${id}`),
};
