import { authApi } from "@/lib/api/endpoints/auth";
import { PasswordForm } from "./password-form";

export default async function AdminAccountPage() {
  const admin = await authApi.me();
  return (
    <div className="max-w-lg">
      <h1 className="mb-1 text-2xl font-semibold tracking-tight">Your account</h1>
      <p className="mb-8 text-sm text-muted-foreground">
        {admin.email} · {admin.role === "SUPER_ADMIN" ? "Super Admin" : "Editor"}
        {admin.hasPassword ? "" : " · signs in with Google only"}
      </p>
      <PasswordForm hasPassword={admin.hasPassword} />
    </div>
  );
}
