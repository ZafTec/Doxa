import Link from "next/link";
import { adminUsersApi } from "@/lib/api/endpoints/admin-users";
import { authApi } from "@/lib/api/endpoints/auth";
import { PageHeader } from "@/app/admin/components/page-header";
import { AdminUserRowActions } from "./admin-user-row-actions";
import { buttonVariants } from "@/app/components/ui/button";
import { Eyebrow } from "@/app/components/ui/eyebrow";

export default async function AdminUsersPage() {
  const [admins, currentAdmin] = await Promise.all([adminUsersApi.list(), authApi.me()]);
  const canManage = currentAdmin.role === "SUPER_ADMIN";

  return (
    <div>
      <PageHeader
        title="Team"
        help={canManage ? "Who can sign in here, and what they can do." : "The people you work with here."}
        action={
          canManage && (
            <Link href="/admin/users/new" className={buttonVariants({ size: "md" })}>
              Add a team member
            </Link>
          )
        }
      />

      <div className="overflow-x-auto">
      <table className="w-full border-collapse text-sm">
        <thead>
          <Eyebrow as="tr" className="border-b border-border text-left">
            <th className="py-3 pr-4">Email</th>
            <th className="py-3 pr-4">Name</th>
            <th className="py-3 pr-4">Role</th>
            <th className="py-3 pr-4">Sign-in</th>
            <th className="py-3 pr-4">Last login</th>
            <th className="py-3 pr-4" />
          </Eyebrow>
        </thead>
        <tbody>
          {admins.map((admin) => (
            <tr key={admin.id} className="border-b border-border">
              <td className="py-3 pr-4 font-medium">{admin.email}</td>
              <td className="py-3 pr-4 text-muted-foreground">{admin.name ?? "—"}</td>
              <td className="py-3 pr-4 text-muted-foreground">
                {admin.role === "SUPER_ADMIN" ? "Super Admin" : "Editor"}
              </td>
              <td className="py-3 pr-4 text-muted-foreground">
                {[admin.hasPassword && "Password", process.env.GOOGLE_CLIENT_ID && "Google"].filter(Boolean).join(" + ") || "Not set up"}
              </td>
              <td className="py-3 pr-4 text-muted-foreground">
                {admin.lastLoginAt ? new Date(admin.lastLoginAt).toLocaleDateString() : "Never"}
              </td>
              <td className="py-3 pr-4 text-right">
                {canManage && <AdminUserRowActions admin={admin} isSelf={admin.id === currentAdmin.id} />}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </div>
  );
}
