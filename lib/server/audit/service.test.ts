import { describe, expect, test } from "bun:test";
import { actorMask, auditVisibility } from "./service";

const prisma = {
  adminUser: { findMany: async () => [{ id: "s1", email: "boss@doxa.test", name: "Boss" }] },
} as unknown as Parameters<typeof actorMask>[0];

describe("audit visibility", () => {
  test("super admins see everything", () => {
    expect(auditVisibility("SUPER_ADMIN", ["s1"])).toEqual({});
  });

  test("editors never see super admin entries, including ones from before a promotion", () => {
    expect(auditVisibility("EDITOR", ["s1"])).toEqual({ actorRole: { not: "SUPER_ADMIN" }, actorId: { notIn: ["s1"] } });
  });

  test("super admin names are masked for editors only", async () => {
    const forEditor = await actorMask(prisma, "EDITOR");
    expect(forEditor("Boss")).toBeNull();
    expect(forEditor("boss@doxa.test")).toBeNull();
    expect(forEditor("Sam")).toBe("Sam");
    expect((await actorMask(prisma, "SUPER_ADMIN"))("Boss")).toBe("Boss");
  });
});
