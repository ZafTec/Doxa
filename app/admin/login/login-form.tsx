"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useZodForm } from "@/lib/validation/use-zod-form";
import { loginSchema } from "@/lib/validation/admin-schemas";
import { authClientApi } from "@/lib/api/endpoints/auth-client";
import { ApiError } from "@/lib/api/errors";
import { FormField, inputClassName } from "@/app/admin/components/form-field";
import { FormError } from "@/app/admin/components/form-error";
import { Button, buttonVariants } from "@/app/components/ui/button";

/**
 * Google is the way in. Email and password stays one click away for staff
 * who set a password (and is shown straight away when Google isn't set up).
 */
export function SignInOptions({
  googleEnabled,
  startWithPassword,
}: {
  googleEnabled: boolean;
  startWithPassword: boolean;
}) {
  const [showPassword, setShowPassword] = useState(!googleEnabled || startWithPassword);
  const [openedByToggle, setOpenedByToggle] = useState(false);

  if (!googleEnabled) return <LoginForm />;

  const toggle = "text-sm text-muted-foreground underline underline-offset-4 transition-colors hover:text-foreground";

  return (
    <div className="space-y-6">
      <a
        href="/api/auth/google"
        className={buttonVariants({
          size: "lg",
          variant: showPassword ? "secondary" : "primary",
          className: "w-full",
        })}
      >
        <GoogleMark />
        Continue with Google
      </a>

      {showPassword ? (
        <div className="space-y-5 border-t border-border pt-6">
          <LoginForm autoFocus={openedByToggle} />
          <button type="button" className={toggle} onClick={() => setShowPassword(false)}>
            Hide password sign-in
          </button>
        </div>
      ) : (
        <p className="text-center">
          <button
            type="button"
            className={toggle}
            onClick={() => {
              setOpenedByToggle(true);
              setShowPassword(true);
            }}
          >
            Sign in with email and password instead
          </button>
        </p>
      )}
    </div>
  );
}

export function LoginForm({ autoFocus = false }: { autoFocus?: boolean }) {
  const router = useRouter();
  const [reveal, setReveal] = useState(false);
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
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      <FormError message={error} />
      <FormField label="Email" error={errors.email?.message}>
        <input
          {...register("email")}
          type="email"
          autoComplete="username"
          autoFocus={autoFocus}
          className={inputClassName + " h-11"}
        />
      </FormField>
      <FormField label="Password" error={errors.password?.message}>
        <input {...register("password")} type={reveal ? "text" : "password"} autoComplete="current-password" className={inputClassName + " h-11"} />
      </FormField>
      <label className="!mt-2 flex min-h-11 cursor-pointer items-center gap-2 text-sm text-muted-foreground">
        <input type="checkbox" className="size-4 accent-[var(--accent)]" checked={reveal} onChange={(e) => setReveal(e.target.checked)} />
        Show password
      </label>
      <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
        {isSubmitting ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" aria-hidden>
      <path
        fill="currentColor"
        d="M21.6 12.23c0-.68-.06-1.34-.17-1.98H12v3.75h5.4a4.62 4.62 0 0 1-2 3.03v2.5h3.24c1.9-1.75 3-4.32 3-7.3Z"
      />
      <path
        fill="currentColor"
        d="M12 22c2.7 0 4.97-.89 6.63-2.42l-3.24-2.5c-.9.6-2.05.96-3.39.96-2.6 0-4.8-1.76-5.59-4.12H3.06v2.59A10 10 0 0 0 12 22Z"
      />
      <path
        fill="currentColor"
        d="M6.41 13.92a5.99 5.99 0 0 1 0-3.84V7.49H3.06a10 10 0 0 0 0 9.02l3.35-2.59Z"
      />
      <path
        fill="currentColor"
        d="M12 6.04c1.47 0 2.79.5 3.82 1.49l2.87-2.87A9.96 9.96 0 0 0 12 2a10 10 0 0 0-8.94 5.49l3.35 2.59C7.2 7.8 9.4 6.04 12 6.04Z"
      />
    </svg>
  );
}
