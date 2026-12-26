import Link from "next/link";
import { db } from "@/lib/server/db";
import { setupAvailability } from "@/lib/server/auth/setup";
import { SignInOptions } from "./login-form";
import { FormAlert } from "@/app/components/ui/form-feedback";
import { DoxaLogo } from "@/app/components/ui/doxa-logo";
import { textLinkClassName } from "@/app/components/ui/text-link";

export const dynamic = "force-dynamic";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const sp = await searchParams;
  const error = typeof sp.error === "string" ? sp.error : undefined;
  const method = typeof sp.method === "string" ? sp.method : undefined;
  const googleEnabled = Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
  const setupOpen = (await setupAvailability(db()).catch(() => "done")) === "open";

  return (
    <div className="flex min-h-full flex-1 items-center justify-center bg-background px-6">
      <div className="w-full max-w-sm border border-border p-8">
        <DoxaLogo size="sm" className="mb-6" />
        <h1 className="mb-2 text-2xl font-semibold tracking-tight">Sign in to your store</h1>
        <p className="mb-6 text-sm text-muted-foreground">
          {googleEnabled ? "Use the Google account your admin added." : "Sign in with your admin email and password."}
        </p>

        {error === "sign_in_failed" && (
          <FormAlert className="mb-6" message="Google sign-in didn't complete. Please try again." />
        )}

        {error === "not_authorized" && (
          <FormAlert
            className="mb-6"
            message="That Google account isn't on the admin allowlist. Ask a super admin to add you."
          />
        )}

        {setupOpen && (
          <p className="mb-6 border border-border px-4 py-3 text-sm">
            No super admin has a password yet.{" "}
            <Link href="/admin/setup" className={textLinkClassName}>
              Set one up
            </Link>
            {googleEnabled ? " (or continue with Google)." : "."}
          </p>
        )}

        <SignInOptions googleEnabled={googleEnabled} startWithPassword={method === "password"} />
      </div>
    </div>
  );
}
