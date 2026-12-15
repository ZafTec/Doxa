import { redirect } from "next/navigation";
import { authApi } from "@/lib/api/endpoints/auth";
import { storeAdminApi } from "@/lib/api/endpoints/store-admin";
import { Eyebrow } from "@/app/components/ui/eyebrow";
import { DemoCatalog } from "./demo-catalog";
import { SettingsForm } from "./settings-form";

export default async function AdminSettingsPage() {
  const admin = await authApi.me();
  if (admin.role !== "SUPER_ADMIN") redirect("/admin");
  const [settings, demoItems] = await Promise.all([storeAdminApi.settings(), storeAdminApi.demoItemCount()]);

  return (
    <div className="max-w-lg space-y-12">
      <div>
        <h1 className="mb-1 text-2xl font-semibold tracking-tight">Store settings</h1>
        <p className="text-sm text-muted-foreground">
          What shoppers see at checkout and on the help pages. Leave anything you haven&apos;t decided
          empty; the store says so instead of guessing.
        </p>
      </div>
      <SettingsForm settings={settings} />
      <section className="space-y-4 border-t border-border pt-8">
        <Eyebrow as="h2">Demo catalog</Eyebrow>
        <DemoCatalog demoItems={demoItems} />
      </section>
    </div>
  );
}
