"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useZodForm } from "@/lib/validation/use-zod-form";
import { createAdminUserSchema } from "@/lib/validation/admin-schemas";
import { adminUsersClientApi } from "@/lib/api/endpoints/admin-users-client";
import { ApiError } from "@/lib/api/errors";
import { FormField, inputClassName, SubmitButton } from "@/app/admin/components/form-field";

export function AdminUserForm() {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useZodForm(createAdminUserSchema, {
    defaultValues: { role: "EDITOR", email: "", name: "", password: "" },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await adminUsersClientApi.create(values);
      router.push("/admin/users");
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

      <FormField label="Email" error={errors.email?.message}>
        <input
          {...register("email")}
          type="email"
          className={inputClassName}
          placeholder="teammate@example.com"
        />
      </FormField>

      <FormField label="Name (optional)" error={errors.name?.message}>
        <input {...register("name")} className={inputClassName} placeholder="Full name" />
      </FormField>

      <FormField label="Role" error={errors.role?.message}>
        <select {...register("role")} className={inputClassName}>
          <option value="EDITOR">Editor</option>
          <option value="SUPER_ADMIN">Super Admin</option>
        </select>
      </FormField>

      <FormField
        label="Starting password (optional, 10+ characters)"
        error={errors.password?.message}
      >
        <input
          {...register("password")}
          type="password"
          autoComplete="new-password"
          className={inputClassName}
          placeholder="Leave empty for Google sign-in only"
        />
      </FormField>
      <p className="text-xs text-muted-foreground">
        Share the starting password with them in person or on a call, and ask them to change it on
        their account page after signing in.
      </p>

      <SubmitButton pending={isSubmitting}>Add admin</SubmitButton>
    </form>
  );
}
