import "server-only";
import { db } from "@/lib/server/db";
import { mailProviderFromEnv, sendMail } from "@/lib/server/mail";
import { dispatchOrderNotification, type NotifyOrderInput } from "./dispatch";
import {
  LogEmailProvider,
  smsProviderFromEnv,
  type DeliveryResult,
  type EmailProvider,
  type NotificationProviders,
  type OutboundEmail,
} from "./providers";

/**
 * Sends order email through the store's shared mail provider (docs/email.md).
 * With no mail provider configured it reports LOGGED, like the log provider.
 */
class StoreMailEmailProvider implements EmailProvider {
  name = "mail";
  async send(message: OutboundEmail): Promise<DeliveryResult> {
    const provider = mailProviderFromEnv();
    const result = await sendMail(message, provider);
    if (provider.name === "none") return { status: "LOGGED", provider: "mail:none" };
    return result.sent
      ? { status: "SENT", provider: `mail:${result.provider}`, id: result.id }
      : { status: "FAILED", provider: `mail:${result.provider}`, error: result.error ?? "not sent" };
  }
}

/** NOTIFY_EMAIL_PROVIDER: "log" (default) or "mail". */
export function emailProviderFromEnv(env: Record<string, string | undefined> = process.env): EmailProvider {
  const name = (env.NOTIFY_EMAIL_PROVIDER ?? "log").trim().toLowerCase();
  if (name === "mail") return new StoreMailEmailProvider();
  if (name !== "log" && name !== "") console.warn(`[notify] unknown NOTIFY_EMAIL_PROVIDER "${name}", logging instead`);
  return new LogEmailProvider();
}

/** Which channels actually deliver right now (anything but the log provider). */
export function notificationDeliveryLive(): { sms: boolean; email: boolean } {
  const email = emailProviderFromEnv();
  return {
    sms: smsProviderFromEnv().name !== "log",
    email: email.name === "mail" && mailProviderFromEnv().name !== "none",
  };
}

export function notificationProvidersFromEnv(): NotificationProviders {
  return { sms: smsProviderFromEnv(), email: emailProviderFromEnv() };
}

/** Sends (or logs) one order notification. Call it inside `after()` so the response isn't held up. */
export function notifyOrder(input: NotifyOrderInput) {
  return dispatchOrderNotification(db(), notificationProvidersFromEnv(), input);
}
