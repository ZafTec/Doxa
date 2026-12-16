"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useZodForm } from "@/lib/validation/use-zod-form";
import { setupFormSchema } from "@/lib/validation/admin-schemas";
import { authClientApi } from "@/lib/api/endpoints/auth-client";
import { ApiError } from "@/lib/api/errors";
import { FormField, inputClassName, SubmitButton } from "@/app/admin/components/form-field";
import { FormError } from "@/app/admin/components/form-error";

export function SetupForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useZodForm(setupFormSchema, { defaultValues: { token: "", email: "", name: "", password: "" } });

  const onSubmit = handleSubmit(async (values) => {
    setError(null);
    try {
      await authClientApi.setup({ ...values, name: values.name || undefined });
      router.push("/admin");
      router.refresh();
    } catch (err) {
      setError(ApiError.fromUnknown(err).message);
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      <FormError message={error} />
      <FormField label="Setup token" error={errors.token?.message}>
        <input {...register("token")} type="password" autoComplete="off" className={inputClassName} />
      </FormField>
      <FormField label="Your email" error={errors.email?.message}>
        <input {...register("email")} type="email" autoComplete="username" className={inputClassName} />
      </FormField>
      <FormField label="Name (optional)" error={errors.name?.message}>
        <input {...register("name")} className={inputClassName} />
      </FormField>
      <FormField label="Password (10 characters or more)" error={errors.password?.message}>
        <input {...register("password")} type="password" autoComplete="new-password" className={inputClassName} />
      </FormField>
      <SubmitButton pending={isSubmitting}>Create super admin</SubmitButton>
    </form>
  );
}
