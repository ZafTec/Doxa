import Link from "next/link";
import { db } from "@/lib/server/db";
import { setupAvailability } from "@/lib/server/auth/setup";
import { SetupForm } from "./setup-form";
import { DoxaLogo } from "@/app/components/ui/doxa-logo";
import { textLinkClassName } from "@/app/components/ui/text-link";

export const dynamic = "force-dynamic";

export default async function AdminSetupPage() {
  const state = await setupAvailability(db());

  return (
    <div className="flex min-h-full flex-1 items-center justify-center bg-background px-6 py-12">
      <div className="w-full max-w-sm border border-border p-8">
        <DoxaLogo size="sm" className="mb-6" />
        <h1 className="mb-4 text-2xl font-semibold tracking-tight">First super admin</h1>
        {state === "open" ? (
          <>
            <p className="mb-6 text-sm text-muted-foreground">
              Paste the <code>SETUP_TOKEN</code> from the deployment&apos;s environment variables and
              choose your sign-in. This page closes for good once a super admin has a password.
            </p>
            <SetupForm />
          </>
        ) : (
          <p className="text-sm text-muted-foreground">
            {state === "done"
              ? "Setup is already done."
              : "Setup isn't configured on this deployment (no SETUP_TOKEN)."}{" "}
            <Link href="/admin/login" className={textLinkClassName}>
              Go to sign in
            </Link>
            .
          </p>
        )}
      </div>
    </div>
  );
}
