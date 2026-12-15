import { afterEach, describe, expect, it } from "bun:test";
import { ApiError } from "@/lib/server/errors";
import { createFirstSuperAdmin, setupAvailability } from "./setup";

function fakeDb(superAdmins: number) {
  const created: unknown[] = [];
  return {
    created,
    adminUser: {
      count: async () => superAdmins,
      upsert: async (args: unknown) => {
        created.push(args);
        return { id: "new" };
      },
    },
  };
}

const input = { token: "t0ken", email: "dev@doxa.test", password: "a long password" };

async function statusOf(promise: Promise<unknown>) {
  const err = await promise.then(() => null, (e: unknown) => e);
  return err instanceof ApiError ? err.status : null;
}

afterEach(() => {
  delete process.env.SETUP_TOKEN;
});

describe("first super admin setup", () => {
  it("is closed without a setup token", async () => {
    expect(await setupAvailability(fakeDb(0) as never)).toBe("not_configured");
    expect(await statusOf(createFirstSuperAdmin(fakeDb(0) as never, input))).toBe(404);
  });

  it("rejects a wrong token", async () => {
    process.env.SETUP_TOKEN = "other";
    expect(await statusOf(createFirstSuperAdmin(fakeDb(0) as never, input))).toBe(401);
  });

  it("closes once a super admin exists", async () => {
    process.env.SETUP_TOKEN = "t0ken";
    const db = fakeDb(1);
    expect(await statusOf(createFirstSuperAdmin(db as never, input))).toBe(410);
    expect(db.created).toHaveLength(0);
  });

  it("creates a protected super admin with a hashed password", async () => {
    process.env.SETUP_TOKEN = "t0ken";
    const db = fakeDb(0);
    await createFirstSuperAdmin(db as never, input);
    const args = db.created[0] as { create: { role: string; isProtected: boolean; passwordHash: string } };
    expect(args.create.role).toBe("SUPER_ADMIN");
    expect(args.create.isProtected).toBe(true);
    expect(args.create.passwordHash.startsWith("scrypt$")).toBe(true);
  });
});
