"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useZodForm } from "@/lib/validation/use-zod-form";
import { loginSchema } from "@/lib/validation/admin-schemas";
import { authClientApi } from "@/lib/api/endpoints/auth-client";
import { ApiError } from "@/lib/api/errors";
import { FormField, inputClassName } from "@/app/admin/components/form-field";
import { FormError } from "@/app/admin/components/form-error";
import { Button } from "@/app/components/ui/button";

export function LoginForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useZodForm(loginSchema, { defaultValues: { email: "", password: "" } });

  const onSubmit = handleSubmit(async (values) => {
    setError(null);
    try {
      await authClientApi.login(values);
      router.push("/admin");
      router.refresh();
    } catch (err) {
      setError(ApiError.fromUnknown(err).message);
    }
  });

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <FormError message={error} />
      <FormField label="Email" error={errors.email?.message}>
        <input {...register("email")} type="email" autoComplete="username" className={inputClassName} />
      </FormField>
      <FormField label="Password" error={errors.password?.message}>
        <input {...register("password")} type="password" autoComplete="current-password" className={inputClassName} />
      </FormField>
      <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
        {isSubmitting ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
}
