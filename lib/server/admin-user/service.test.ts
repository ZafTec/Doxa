import { describe, expect, it, mock } from "bun:test";
import { ApiError } from "@/lib/server/errors";
import { removeAdminUser, updateAdminUserRole } from "./service";

function buildPrisma(existing: { id: string; isProtected: boolean } | null) {
  return {
    adminUser: {
      findUnique: mock(async () => existing),
      update: mock(async () => ({
        email: "other@doxa.test",
        name: null,
        googleId: null,
        passwordHash: null,
        lastLoginAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        ...existing,
        role: "EDITOR",
      })),
      delete: mock(async () => existing),
    },
  };
}

type Db = Parameters<typeof updateAdminUserRole>[0];

async function expectStatus(promise: Promise<unknown>, status: number) {
  const err = await promise.then(
    () => null,
    (e: unknown) => e,
  );
  expect(err).toBeInstanceOf(ApiError);
  expect((err as ApiError).status).toBe(status);
}

describe("admin user rules", () => {
  it("refuses to change your own role", async () => {
    const prisma = buildPrisma({ id: "me", isProtected: false });
    await expectStatus(
      updateAdminUserRole(prisma as unknown as Db, "me", "me", { role: "EDITOR" }),
      403,
    );
    expect(prisma.adminUser.update).not.toHaveBeenCalled();
  });

  it("refuses to modify or remove a protected admin", async () => {
    const prisma = buildPrisma({ id: "boss", isProtected: true });
    await expectStatus(
      updateAdminUserRole(prisma as unknown as Db, "boss", "me", { role: "EDITOR" }),
      403,
    );
    await expectStatus(removeAdminUser(prisma as unknown as Db, "boss", "me"), 403);
    expect(prisma.adminUser.delete).not.toHaveBeenCalled();
  });

  it("404s for an unknown admin", async () => {
    const prisma = buildPrisma(null);
    await expectStatus(removeAdminUser(prisma as unknown as Db, "ghost", "me"), 404);
  });

  it("updates another, unprotected admin", async () => {
    const prisma = buildPrisma({ id: "other", isProtected: false });
    await updateAdminUserRole(prisma as unknown as Db, "other", "me", { role: "EDITOR" });
    expect(prisma.adminUser.update).toHaveBeenCalledWith({
      where: { id: "other" },
      data: { role: "EDITOR" },
    });
  });
});
