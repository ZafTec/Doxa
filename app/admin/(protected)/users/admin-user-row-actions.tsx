"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { adminUsersClientApi } from "@/lib/api/endpoints/admin-users-client";
import { ApiError } from "@/lib/api/errors";
import type { AdminRole, AdminUser } from "@/lib/api/endpoints/types";
import { Select } from "@/app/components/ui/input";
import { eyebrowBaseClassName } from "@/app/components/ui/eyebrow";

export function AdminUserRowActions({
  admin,
  isSelf,
}: {
  admin: AdminUser;
  isSelf: boolean;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [settingPassword, setSettingPassword] = useState(false);
  const [password, setPassword] = useState("");

  async function handleRoleChange(role: AdminRole) {
    setPending(true);
    setError(null);
    try {
      await adminUsersClientApi.updateRole(admin.id, { role });
      router.refresh();
    } catch (err) {
      setError(ApiError.fromUnknown(err).message);
    } finally {
      setPending(false);
    }
  }

  async function handleRemove() {
    setPending(true);
    setError(null);
    try {
      await adminUsersClientApi.remove(admin.id);
      router.refresh();
    } catch (err) {
      setError(ApiError.fromUnknown(err).message);
      setPending(false);
    }
  }

  async function handleSetPassword(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 10) {
      setError("Use at least 10 characters");
      return;
    }
    setPending(true);
    setError(null);
    try {
      await adminUsersClientApi.setPassword(admin.id, password);
      setPassword("");
      setSettingPassword(false);
      router.refresh();
    } catch (err) {
      setError(ApiError.fromUnknown(err).message);
    } finally {
      setPending(false);
    }
  }

  if (isSelf) {
    return <span className="text-xs text-muted-foreground">You</span>;
  }

  if (admin.isProtected) {
    return <span className="text-xs text-muted-foreground">Protected</span>;
  }

  if (settingPassword) {
    return (
      <form onSubmit={handleSetPassword} className="flex items-center justify-end gap-3">
        {error && (
          <span className="text-xs text-foreground underline decoration-2 underline-offset-2">{error}</span>
        )}
        <input
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="New password"
          aria-label={`New password for ${admin.email}`}
          className="w-40 border border-border bg-background px-2 py-1 text-xs outline-none focus:border-accent"
        />
        <button type="submit" disabled={pending} className={eyebrowBaseClassName + " text-foreground disabled:opacity-40"}>
          Save
        </button>
        <button
          type="button"
          onClick={() => setSettingPassword(false)}
          className={eyebrowBaseClassName + " text-muted-foreground hover:text-foreground"}
        >
          Cancel
        </button>
      </form>
    );
  }

  return (
    <div className="flex items-center justify-end gap-3">
      {error && (
        <span className="text-xs text-foreground underline decoration-2 underline-offset-2">
          {error}
        </span>
      )}
      <Select
        compact
        value={admin.role}
        disabled={pending}
        onChange={(e) => handleRoleChange(e.target.value as AdminRole)}
      >
        <option value="EDITOR">Editor</option>
        <option value="SUPER_ADMIN">Super Admin</option>
      </Select>
      <button
        type="button"
        onClick={() => setSettingPassword(true)}
        disabled={pending}
        className={
          eyebrowBaseClassName +
          " text-muted-foreground transition-colors hover:text-foreground disabled:opacity-40"
        }
      >
        {admin.hasPassword ? "Reset password" : "Set password"}
      </button>
      <button
        type="button"
        onClick={handleRemove}
        disabled={pending}
        className={
          eyebrowBaseClassName +
          " text-muted-foreground transition-colors hover:text-foreground disabled:opacity-40"
        }
      >
        Remove
      </button>
    </div>
  );
}
