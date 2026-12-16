"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useZodForm } from "@/lib/validation/use-zod-form";
import { itemVariantFormSchema } from "@/lib/validation/admin-schemas";
import { itemsClientApi } from "@/lib/api/endpoints/items-client";
import { ApiError } from "@/lib/api/errors";
import { minorToMajorString } from "@/lib/util/money";
import { FormField, inputClassName, SubmitButton } from "@/app/admin/components/form-field";
import { FormError } from "@/app/admin/components/form-error";

export type VariantFormValues = {
  id: string;
  name: string;
  description: string;
  color: string;
  price: number;
  stockQuantity: number;
};

/** Create a variant (no `variant`) or edit one. Price is typed in birr, stored in santim. */
export function VariantForm({ itemId, variant }: { itemId: string; variant?: VariantFormValues }) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useZodForm(itemVariantFormSchema, {
    defaultValues: variant
      ? {
          name: variant.name,
          description: variant.description,
          color: variant.color,
          price: minorToMajorString(variant.price),
          stockQuantity: variant.stockQuantity,
        }
      : { name: "", description: "", color: "", price: "", stockQuantity: 0 },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      if (variant) {
        await itemsClientApi.updateVariant(variant.id, values);
        router.push(`/admin/items/${itemId}`);
      } else {
        const created = await itemsClientApi.createVariant({ ...values, itemId });
        router.push(`/admin/items/${itemId}/variants/${created.id}/assets`);
      }
      router.refresh();
    } catch (err) {
      setFormError(ApiError.fromUnknown(err).message);
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      <FormError message={formError} />

      <FormField label="Name shoppers see" error={errors.name?.message}>
        <input {...register("name")} className={inputClassName} placeholder="Field Automatic 38" />
      </FormField>

      <FormField label="Description" error={errors.description?.message}>
        <textarea
          {...register("description")}
          rows={4}
          className={inputClassName}
          placeholder="Case size, movement, strap, water resistance."
        />
      </FormField>

      <FormField label="Color" error={errors.color?.message}>
        <input {...register("color")} className={inputClassName} placeholder="Black" />
      </FormField>

      <FormField label="Price (birr)" error={errors.price?.message}>
        <input
          {...register("price")}
          inputMode="decimal"
          className={inputClassName + " tabular-nums"}
          placeholder="3950"
        />
      </FormField>

      <FormField label="Stock quantity" error={errors.stockQuantity?.message}>
        <input
          {...register("stockQuantity")}
          type="number"
          min={0}
          step={1}
          className={inputClassName + " tabular-nums"}
        />
      </FormField>

      <SubmitButton pending={isSubmitting}>{variant ? "Save variant" : "Create variant"}</SubmitButton>
    </form>
  );
}
