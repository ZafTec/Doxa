"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useZodForm } from "@/lib/validation/use-zod-form";
import { changePasswordSchema } from "@/lib/validation/admin-schemas";
import { authClientApi } from "@/lib/api/endpoints/auth-client";
import { ApiError } from "@/lib/api/errors";
import { FormField, inputClassName, SubmitButton } from "@/app/admin/components/form-field";
import { FormError, FormNotice } from "@/app/admin/components/form-error";

export function PasswordForm({ hasPassword }: { hasPassword: boolean }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useZodForm(changePasswordSchema, {
    defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
  });

  const onSubmit = handleSubmit(async (values) => {
    setError(null);
    setNotice(null);
    try {
      await authClientApi.changePassword({
        currentPassword: hasPassword ? values.currentPassword : undefined,
        newPassword: values.newPassword,
      });
      reset();
      setNotice("Password saved. Other devices signed in to your account are now signed out.");
      router.refresh();
    } catch (err) {
      setError(ApiError.fromUnknown(err).message);
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      <FormError message={error} />
      <FormNotice message={notice} />
      {hasPassword && (
        <FormField label="Current password" error={errors.currentPassword?.message}>
          <input {...register("currentPassword")} type="password" autoComplete="current-password" className={inputClassName} />
        </FormField>
      )}
      <FormField label="New password (10 characters or more)" error={errors.newPassword?.message}>
        <input {...register("newPassword")} type="password" autoComplete="new-password" className={inputClassName} />
      </FormField>
      <FormField label="New password again" error={errors.confirmPassword?.message}>
        <input {...register("confirmPassword")} type="password" autoComplete="new-password" className={inputClassName} />
      </FormField>
      <SubmitButton pending={isSubmitting}>{hasPassword ? "Change password" : "Add a password"}</SubmitButton>
    </form>
  );
}
