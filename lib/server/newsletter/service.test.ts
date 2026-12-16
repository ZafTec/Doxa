import { describe, expect, test } from "bun:test";
import { NEWSLETTER_CHECKBOX_CONSENT, NEWSLETTER_FORM_CONSENT } from "@/lib/content/newsletter";
import { CONFIRM_TOKEN_TTL_MS, confirmSubscription, maskEmail, subscribe, unsubscribeByEmail, unsubscribeByToken } from "./service";

type Row = {
  id: string;
  email: string;
  status: "PENDING" | "SUBSCRIBED" | "UNSUBSCRIBED";
  source: string;
  consentText: string;
  consentAt: Date;
  confirmedAt: Date | null;
  unsubscribedAt: Date | null;
  unsubscribeToken: string;
  confirmToken: string | null;
};

/** Just enough of prisma.newsletterSubscriber for the service. */
function fakeDb() {
  const rows: Row[] = [];
  const find = (where: Partial<Row>) =>
    rows.find((r) => Object.entries(where).every(([k, v]) => r[k as keyof Row] === v)) ?? null;
  const api = {
    findUnique: async ({ where }: { where: Partial<Row> }) => find(where),
    upsert: async ({ where, update, create }: { where: { email: string }; update: Partial<Row>; create: Omit<Row, "id"> }) => {
      const found = find(where);
      if (found) return Object.assign(found, update);
      const row = { ...create, id: String(rows.length + 1) } as Row;
      rows.push(row);
      return row;
    },
    update: async ({ where, data }: { where: { id: string }; data: Partial<Row> }) => Object.assign(find(where)!, data),
    updateMany: async ({ where, data }: { where: { email: string }; data: Partial<Row> }) => {
      const r = find({ email: where.email });
      if (r && r.status !== "UNSUBSCRIBED") Object.assign(r, data);
      return { count: r ? 1 : 0 };
    },
  };
  return { rows, db: { newsletterSubscriber: api } as never };
}

const now = new Date("2026-12-16T10:00:00Z");

describe("newsletter subscribe", () => {
  test("single opt-in subscribes at once and records consent", async () => {
    const { db, rows } = fakeDb();
    const r = await subscribe(db, { email: "a@x.com", source: "FOOTER" }, { doubleOptIn: false, now });
    expect(r.outcome).toBe("subscribed");
    expect(r.confirmToken).toBeNull();
    expect(rows[0].status).toBe("SUBSCRIBED");
    expect(rows[0].consentText).toBe(NEWSLETTER_FORM_CONSENT);
    expect(rows[0].confirmedAt).toEqual(now);
    expect(rows[0].unsubscribeToken.length).toBeGreaterThan(20);
  });

  test("checkbox sources store the checkbox wording", async () => {
    const { db, rows } = fakeDb();
    await subscribe(db, { email: "a@x.com", source: "CHECKOUT" }, { doubleOptIn: false, now });
    expect(rows[0].consentText).toBe(NEWSLETTER_CHECKBOX_CONSENT);
  });

  test("double opt-in waits as pending until confirmed", async () => {
    const { db, rows } = fakeDb();
    const r = await subscribe(db, { email: "a@x.com", source: "FOOTER" }, { doubleOptIn: true, now });
    expect(r.outcome).toBe("confirm_email");
    expect(rows[0].status).toBe("PENDING");
    expect(await confirmSubscription(db, r.confirmToken!, now)).toBe("confirmed");
    expect(rows[0].status).toBe("SUBSCRIBED");
    expect(rows[0].confirmToken).toBeNull();
    expect(await confirmSubscription(db, r.confirmToken!, now)).toBe("invalid");
  });

  test("confirmation links expire", async () => {
    const { db } = fakeDb();
    const r = await subscribe(db, { email: "a@x.com", source: "FOOTER" }, { doubleOptIn: true, now });
    const later = new Date(now.getTime() + CONFIRM_TOKEN_TTL_MS + 1000);
    expect(await confirmSubscription(db, r.confirmToken!, later)).toBe("expired");
  });

  test("signing up again while subscribed changes nothing", async () => {
    const { db, rows } = fakeDb();
    await subscribe(db, { email: "a@x.com", source: "FOOTER" }, { doubleOptIn: false, now });
    const token = rows[0].unsubscribeToken;
    const again = await subscribe(db, { email: "a@x.com", source: "CHECKOUT" }, { doubleOptIn: true, now });
    expect(again.outcome).toBe("subscribed");
    expect(rows[0].source).toBe("FOOTER");
    expect(rows[0].unsubscribeToken).toBe(token);
  });

  test("unsubscribe by token, then sign up again records fresh consent", async () => {
    const { db, rows } = fakeDb();
    const r = await subscribe(db, { email: "jane@x.com", source: "FOOTER" }, { doubleOptIn: false, now });
    expect(await unsubscribeByToken(db, r.unsubscribeToken, now)).toEqual({ email: "j***@x.com" });
    expect(rows[0].status).toBe("UNSUBSCRIBED");
    // Idempotent.
    await unsubscribeByToken(db, r.unsubscribeToken, now);
    const later = new Date(now.getTime() + 60_000);
    await subscribe(db, { email: "jane@x.com", source: "CHECKOUT" }, { doubleOptIn: false, now: later });
    expect(rows[0].status).toBe("SUBSCRIBED");
    expect(rows[0].unsubscribedAt).toBeNull();
    expect(rows[0].consentAt).toEqual(later);
    expect(rows[0].source).toBe("CHECKOUT");
  });

  test("unknown unsubscribe token is a 404, unknown email is silent", async () => {
    const { db } = fakeDb();
    await expect(unsubscribeByToken(db, "nope-nope-nope")).rejects.toThrow();
    await unsubscribeByEmail(db, "nobody@x.com");
  });

  test("maskEmail", () => {
    expect(maskEmail("jane@example.com")).toBe("j***@example.com");
  });
});
