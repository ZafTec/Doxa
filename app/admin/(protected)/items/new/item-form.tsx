"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useZodForm } from "@/lib/validation/use-zod-form";
import { createItemSchema } from "@/lib/validation/admin-schemas";
import { itemsClientApi } from "@/lib/api/endpoints/items-client";
import { ApiError } from "@/lib/api/errors";
import type { Category } from "@/lib/api/endpoints/types";
import { FormField, inputClassName, SubmitButton } from "@/app/admin/components/form-field";

export type ItemFormValues = { id: string; brand: string; categoryId: string; description: string };

/** Create an item, or edit one when `item` is given. */
export function ItemForm({ categories, item }: { categories: Category[]; item?: ItemFormValues }) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useZodForm(createItemSchema, {
    defaultValues: item
      ? { brand: item.brand, categoryId: item.categoryId, description: item.description }
      : { brand: "", categoryId: "", description: "" },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      if (item) {
        await itemsClientApi.update(item.id, values);
        router.push(`/admin/items/${item.id}`);
      } else {
        const created = await itemsClientApi.create(values);
        router.push(`/admin/items/${created.id}/variants/new`);
      }
      router.refresh();
    } catch (err) {
      setFormError(ApiError.fromUnknown(err).message);
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      {formError && (
        <p className="border border-border bg-muted px-4 py-3 text-sm">{formError}</p>
      )}

      <FormField label="Brand" error={errors.brand?.message}>
        <input {...register("brand")} className={inputClassName} placeholder="Brand name" />
      </FormField>

      <FormField label="Category" error={errors.categoryId?.message}>
        <select {...register("categoryId")} className={inputClassName}>
          <option value="" disabled>
            Select a category
          </option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </FormField>

      <FormField label="Description" error={errors.description?.message}>
        <textarea
          {...register("description")}
          className={`${inputClassName} min-h-24`}
          placeholder="What the watch is, in a sentence."
        />
      </FormField>

      <SubmitButton pending={isSubmitting}>{item ? "Save details" : "Create product"}</SubmitButton>
    </form>
  );
}
