import { redirect } from "next/navigation";
import { authApi } from "@/lib/api/endpoints/auth";
import { AdminShell } from "@/app/admin/components/admin-shell";
import { storeAdminApi } from "@/lib/api/endpoints/store-admin";

// Admin screens read the database and the session cookie on every request;
// never prerender them at build time.
export const dynamic = "force-dynamic";

export default async function ProtectedAdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  let admin;
  try {
    admin = await authApi.me();
  } catch {
    redirect("/admin/login");
  }

  const [unreadMessages, pendingOrders] = await Promise.all([
    storeAdminApi.unreadMessages().catch(() => 0),
    storeAdminApi
      .orders({ status: "PENDING", page: 1 })
      .then((r) => r.totalCount)
      .catch(() => 0),
  ]);

  return (
    <AdminShell admin={admin} unreadMessages={unreadMessages} pendingOrders={pendingOrders}>
      {children}
    </AdminShell>
  );
}
