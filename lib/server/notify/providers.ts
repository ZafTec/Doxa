/**
 * Delivery channels for order notifications. A provider sends one message
 * and reports what happened; it never throws for an ordinary failure.
 * The log providers send nothing: the dispatcher records the message in
 * NotificationLog with status LOGGED. See docs/notifications.md.
 */

export type NotificationDeliveryStatus = "LOGGED" | "SENT" | "FAILED";

export type DeliveryResult = {
  status: NotificationDeliveryStatus;
  provider: string;
  id?: string;
  error?: string;
};

export type OutboundSms = { to: string; text: string };
export type OutboundEmail = { to: string; subject: string; text: string; html: string };

export interface SmsProvider {
  name: string;
  send(message: OutboundSms): Promise<DeliveryResult>;
}

export interface EmailProvider {
  name: string;
  send(message: OutboundEmail): Promise<DeliveryResult>;
}

/** "+251938937079" -> "+251******079": enough to tell numbers apart in server logs. */
export function maskPhone(phone: string): string {
  return phone.length > 7 ? `${phone.slice(0, 4)}${"*".repeat(phone.length - 7)}${phone.slice(-3)}` : "***";
}

export class LogSmsProvider implements SmsProvider {
  name = "log";
  async send(message: OutboundSms): Promise<DeliveryResult> {
    console.info(`[notify] sms not sent (no provider) to ${maskPhone(message.to)}: ${message.text.length} chars`);
    return { status: "LOGGED", provider: this.name };
  }
}

export class LogEmailProvider implements EmailProvider {
  name = "log";
  async send(message: OutboundEmail): Promise<DeliveryResult> {
    console.info(`[notify] email not sent (no provider): "${message.subject}"`);
    return { status: "LOGGED", provider: this.name };
  }
}

export type NotificationProviders = { sms: SmsProvider; email: EmailProvider };

/** SMS provider names NOTIFY_SMS_PROVIDER understands. Add new ones here. */
export function smsProviderFromEnv(env: Record<string, string | undefined> = process.env): SmsProvider {
  const name = (env.NOTIFY_SMS_PROVIDER ?? "log").trim().toLowerCase();
  if (name !== "log" && name !== "") console.warn(`[notify] unknown NOTIFY_SMS_PROVIDER "${name}", logging instead`);
  return new LogSmsProvider();
}
