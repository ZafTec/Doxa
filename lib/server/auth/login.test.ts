import { describe, expect, it } from "bun:test";
import type { AdminUserModel as AdminUser } from "@/prisma/generated/models";
import { loginWithPassword, MAX_FAILED_LOGINS } from "./login";
import { hashPassword } from "./password";

function fakeDb(row: Partial<AdminUser> | null) {
  let current = row ? ({ failedLoginAttempts: 0, lockedUntil: null, ...row } as AdminUser) : null;
  return {
    get row() {
      return current;
    },
    adminUser: {
      findUnique: async ({ where }: { where: { email: string } }) =>
        current && current.email === where.email ? current : null,
      update: async ({ data }: { data: Partial<AdminUser> }) => {
        current = { ...(current as AdminUser), ...data };
        return current;
      },
    },
  };
}

describe("password login", () => {
  it("signs in with the right password, case-insensitive email", async () => {
    const db = fakeDb({ id: "a1", email: "staff@doxa.test", passwordHash: await hashPassword("long enough pw") });
    const result = await loginWithPassword(db as never, "Staff@Doxa.test", "long enough pw");
    expect(result.ok).toBe(true);
  });

  it("returns the same answer for an unknown email and a wrong password", async () => {
    const db = fakeDb({ id: "a1", email: "staff@doxa.test", passwordHash: await hashPassword("long enough pw") });
    expect(await loginWithPassword(db as never, "nobody@doxa.test", "x")).toEqual({ ok: false, reason: "invalid" });
    expect(await loginWithPassword(db as never, "staff@doxa.test", "wrong")).toEqual({ ok: false, reason: "invalid" });
  });

  it("locks after too many wrong passwords, even for the right one", async () => {
    const db = fakeDb({ id: "a1", email: "staff@doxa.test", passwordHash: await hashPassword("long enough pw") });
    for (let i = 0; i < MAX_FAILED_LOGINS; i++) await loginWithPassword(db as never, "staff@doxa.test", "wrong");
    const result = await loginWithPassword(db as never, "staff@doxa.test", "long enough pw");
    expect(result).toMatchObject({ ok: false, reason: "locked" });
  });

  it("refuses accounts with no password (Google only)", async () => {
    const db = fakeDb({ id: "a1", email: "g@doxa.test", passwordHash: null });
    expect(await loginWithPassword(db as never, "g@doxa.test", "anything")).toEqual({ ok: false, reason: "invalid" });
  });
});
