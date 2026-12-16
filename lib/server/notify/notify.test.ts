import { describe, expect, test } from "bun:test";
import { dispatchOrderNotification } from "./dispatch";
import { LogEmailProvider, LogSmsProvider, maskPhone, type NotificationProviders } from "./providers";
import { NOTIFICATION_TEMPLATES, renderEmail, renderSms, type OrderMessageContext } from "./templates";

const ctx: OrderMessageContext = {
  storeName: "Doxa",
  number: "DX-HGV7F5",
  firstName: "Abebe",
  total: "ETB 13,000",
  paymentMethod: "CASH_ON_DELIVERY",
  paid: false,
  orderUrl: "https://doxa.test/order/DX-HGV7F5?t=abc",
  deliveryWindow: null,
  storePhone: null,
  staffMessage: null,
};

describe("templates", () => {
  test("every template puts the order number and the order link in both channels", () => {
    for (const t of NOTIFICATION_TEMPLATES) {
      const sms = renderSms(t, ctx);
      const email = renderEmail(t, ctx);
      expect(sms).toContain("DX-HGV7F5");
      expect(sms).toContain(ctx.orderUrl);
      expect(email.subject).toContain("DX-HGV7F5");
      expect(email.text).toContain("Order number: DX-HGV7F5");
      expect(email.html).toContain(ctx.orderUrl.replace("&", "&amp;"));
    }
  });

  test("cash on delivery reminder, bank transfer reference, delivery window and staff message", () => {
    expect(renderSms("ORDER_OUT_FOR_DELIVERY", ctx)).toContain("Please have ETB 13,000 ready.");
    expect(renderSms("ORDER_OUT_FOR_DELIVERY", { ...ctx, paid: true })).not.toContain("ready");
    expect(renderSms("ORDER_PLACED", { ...ctx, paymentMethod: "BANK_TRANSFER" })).toContain("reference");
    expect(renderSms("ORDER_CONFIRMED", { ...ctx, deliveryWindow: "Fri 18 Dec" })).toContain("Expected delivery: Fri 18 Dec.");
    expect(renderSms("ORDER_CANCELLED", { ...ctx, staffMessage: "The strap is out of stock." })).toContain(
      "The strap is out of stock.",
    );
  });

  test("email html escapes what customers and staff typed", () => {
    const email = renderEmail("ORDER_CANCELLED", { ...ctx, firstName: "<b>x</b>", staffMessage: "<script>" });
    expect(email.html).not.toContain("<script>");
    expect(email.html).toContain("&lt;b&gt;x&lt;/b&gt;");
  });

  test("masks phones in server logs", () => {
    expect(maskPhone("+251938937079")).toBe("+251******079");
  });
});

type LogRow = { orderId: string; template: string; channel: string; status: string; recipient: string; body: string };

function fakeDb(order: Record<string, unknown> | null) {
  const logs: LogRow[] = [];
  const db = {
    order: { findUnique: async () => order },
    storeSettings: { findUnique: async () => ({ contactPhone: "+251 11 000 0000" }) },
    notificationLog: {
      findFirst: async ({ where }: { where: { orderId: string; template: string; channel: string; status: { in: string[] } } }) =>
        logs.find(
          (l) =>
            l.orderId === where.orderId &&
            l.template === where.template &&
            l.channel === where.channel &&
            where.status.in.includes(l.status),
        ) ?? null,
      create: async ({ data }: { data: LogRow }) => {
        logs.push(data);
        return data;
      },
    },
  };
  return { db: db as unknown as Parameters<typeof dispatchOrderNotification>[0], logs };
}

const order = {
  id: "o1",
  number: "DX-HGV7F5",
  accessToken: "tok",
  customerName: "Abebe Kebede",
  phone: "+251911234567",
  email: null as string | null,
  total: 1300000,
  currency: "ETB",
  paymentMethod: "CASH_ON_DELIVERY",
  paymentStatus: "UNPAID",
  deliveryWindowStart: null,
  deliveryWindowEnd: null,
};

const providers: NotificationProviders = { sms: new LogSmsProvider(), email: new LogEmailProvider() };

describe("dispatchOrderNotification", () => {
  test("logs an SMS, and an email only when the order has one", async () => {
    const a = fakeDb(order);
    await dispatchOrderNotification(a.db, providers, { orderId: "o1", template: "ORDER_PLACED" });
    expect(a.logs.map((l) => [l.channel, l.status])).toEqual([["SMS", "LOGGED"]]);

    const b = fakeDb({ ...order, email: "a@example.com" });
    await dispatchOrderNotification(b.db, providers, { number: "DX-HGV7F5", template: "ORDER_CONFIRMED" });
    expect(b.logs.map((l) => l.channel)).toEqual(["SMS", "EMAIL"]);
    expect(b.logs[1].recipient).toBe("a@example.com");
  });

  test("never sends the same template twice for an order", async () => {
    const a = fakeDb(order);
    await dispatchOrderNotification(a.db, providers, { orderId: "o1", template: "ORDER_DELIVERED" });
    const second = await dispatchOrderNotification(a.db, providers, { orderId: "o1", template: "ORDER_DELIVERED" });
    expect(second).toEqual([{ channel: "SMS", result: "skipped_duplicate" }]);
    expect(a.logs).toHaveLength(1);
  });

  test("a provider that throws is logged as FAILED and doesn't throw", async () => {
    const a = fakeDb(order);
    const broken: NotificationProviders = {
      ...providers,
      sms: { name: "broken", send: async () => Promise.reject(new Error("gateway down")) },
    };
    const out = await dispatchOrderNotification(a.db, broken, { orderId: "o1", template: "ORDER_PLACED" });
    expect(a.logs[0].status).toBe("FAILED");
    expect(out[0].channel).toBe("SMS");
    // A failed attempt can be retried.
    await dispatchOrderNotification(a.db, providers, { orderId: "o1", template: "ORDER_PLACED" });
    expect(a.logs.map((l) => l.status)).toEqual(["FAILED", "LOGGED"]);
  });

  test("unknown order does nothing", async () => {
    const a = fakeDb(null);
    expect(await dispatchOrderNotification(a.db, providers, { orderId: "nope", template: "ORDER_PLACED" })).toEqual([]);
  });
});
