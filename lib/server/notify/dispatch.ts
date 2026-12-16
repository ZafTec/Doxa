import type { PrismaClient } from "@/prisma/generated/client";
import { formatEthiopianPhone } from "@/lib/content/commerce";
import { absoluteUrl, siteConfig } from "@/lib/seo/config";
import { formatPrice } from "@/lib/util/money";
import { formatDeliveryWindow } from "@/lib/util/order-number";
import type { DeliveryResult, NotificationProviders } from "./providers";
import { renderEmail, renderSms, type NotificationTemplate, type OrderMessageContext } from "./templates";

type Db = Pick<PrismaClient, "order" | "notificationLog" | "storeSettings">;

export type NotifyOrderInput = {
  /** The order, by id or by number. */
  orderId?: string;
  number?: string;
  template: NotificationTemplate;
  /** Message staff wrote for the customer with this change, if any. */
  staffMessage?: string | null;
};

export type NotifyOutcome = { channel: "SMS" | "EMAIL"; result: DeliveryResult | "skipped_duplicate" };

const BODY_LIMIT = 10_000;

/**
 * Renders one order notification and hands it to each channel the order can
 * receive (SMS always, email when the shopper gave one). Every attempt is
 * written to NotificationLog. A template already sent or logged for an order
 * isn't sent again, so a retried request can't text a customer twice.
 * Never throws: notifications must not break the order flow.
 */
export async function dispatchOrderNotification(
  prisma: Db,
  providers: NotificationProviders,
  input: NotifyOrderInput,
): Promise<NotifyOutcome[]> {
  try {
    const where = input.orderId ? { id: input.orderId } : input.number ? { number: input.number } : null;
    if (!where) return [];
    const [order, settings] = await Promise.all([
      prisma.order.findUnique({ where }),
      prisma.storeSettings.findUnique({ where: { id: 1 } }),
    ]);
    if (!order) return [];

    const ctx: OrderMessageContext = {
      storeName: siteConfig.name,
      number: order.number,
      firstName: order.customerName.trim().split(/\s+/)[0] || order.customerName,
      total: formatPrice(order.total, order.currency),
      paymentMethod: order.paymentMethod,
      paid: order.paymentStatus === "PAID",
      orderUrl: absoluteUrl(`/order/${order.number}?t=${encodeURIComponent(order.accessToken)}`),
      deliveryWindow: formatDeliveryWindow(
        order.deliveryWindowStart?.toISOString() ?? null,
        order.deliveryWindowEnd?.toISOString() ?? null,
      ),
      storePhone: settings?.contactPhone ?? null,
      staffMessage: input.staffMessage?.trim() || null,
    };

    const outcomes: NotifyOutcome[] = [];
    const attempts: Array<{
      channel: "SMS" | "EMAIL";
      recipient: string;
      subject: string | null;
      body: string;
      send: () => Promise<DeliveryResult>;
    }> = [];

    const sms = renderSms(input.template, ctx);
    attempts.push({
      channel: "SMS",
      recipient: order.phone,
      subject: null,
      body: sms,
      send: () => providers.sms.send({ to: order.phone, text: sms }),
    });
    if (order.email) {
      const email = renderEmail(input.template, ctx);
      const to = order.email;
      attempts.push({
        channel: "EMAIL",
        recipient: to,
        subject: email.subject,
        body: email.text,
        send: () => providers.email.send({ to, ...email }),
      });
    }

    for (const a of attempts) {
      const already = await prisma.notificationLog.findFirst({
        where: { orderId: order.id, template: input.template, channel: a.channel, status: { in: ["LOGGED", "SENT"] } },
        select: { id: true },
      });
      if (already) {
        outcomes.push({ channel: a.channel, result: "skipped_duplicate" });
        continue;
      }
      let result: DeliveryResult;
      try {
        result = await a.send();
      } catch (err) {
        result = { status: "FAILED", provider: a.channel === "SMS" ? providers.sms.name : providers.email.name, error: String(err) };
      }
      await prisma.notificationLog.create({
        data: {
          orderId: order.id,
          template: input.template,
          channel: a.channel,
          recipient: a.recipient,
          subject: a.subject,
          body: a.body.slice(0, BODY_LIMIT),
          status: result.status,
          provider: result.provider,
          providerMessageId: result.id ?? null,
          error: result.error?.slice(0, 500) ?? null,
        },
      });
      if (result.status === "FAILED") {
        console.error(`[notify] ${a.channel} ${input.template} for ${order.number} failed: ${result.error}`);
      }
      outcomes.push({ channel: a.channel, result });
    }
    return outcomes;
  } catch (err) {
    console.error("[notify] dispatch failed", err);
    return [];
  }
}

/** For the admin log: show phones the way the store writes them. */
export function displayRecipient(channel: "SMS" | "EMAIL", recipient: string): string {
  return channel === "SMS" ? formatEthiopianPhone(recipient) : recipient;
}
