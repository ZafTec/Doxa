import "server-only";

export type MailMessage = {
  to: string;
  subject: string;
  text: string;
  html?: string;
  replyTo?: string;
  headers?: Record<string, string>;
};

export type MailResult = { sent: boolean; provider: string; id?: string; error?: string };

export interface MailProvider {
  name: string;
  send(message: MailMessage): Promise<MailResult>;
}

/**
 * Resend's HTTP API (https://resend.com/docs/api-reference/emails/send-email).
 * Plain fetch, no SDK, so swapping providers is one small class.
 */
export class ResendProvider implements MailProvider {
  name = "resend";
  constructor(
    private apiKey: string,
    private from: string,
  ) {}

  async send(message: MailMessage): Promise<MailResult> {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${this.apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: this.from,
        to: [message.to],
        subject: message.subject,
        text: message.text,
        html: message.html,
        reply_to: message.replyTo,
        headers: message.headers,
      }),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      return { sent: false, provider: this.name, error: `${res.status} ${body.slice(0, 200)}` };
    }
    const data = (await res.json().catch(() => ({}))) as { id?: string };
    return { sent: true, provider: this.name, id: data.id };
  }
}

/** No provider configured: nothing leaves the server. Logs the subject only. */
export class LogOnlyProvider implements MailProvider {
  name = "none";
  async send(message: MailMessage): Promise<MailResult> {
    console.info(`[mail] no provider configured, not sent: "${message.subject}"`);
    return { sent: false, provider: this.name };
  }
}

/** Picks the provider from env. Add a new provider here (and to docs/email.md). */
export function mailProviderFromEnv(env: Record<string, string | undefined> = process.env): MailProvider {
  if (env.RESEND_API_KEY && env.MAIL_FROM) return new ResendProvider(env.RESEND_API_KEY, env.MAIL_FROM);
  return new LogOnlyProvider();
}

/** True when real email can go out, which turns on double opt-in for the newsletter. */
export function mailConfigured(env: Record<string, string | undefined> = process.env): boolean {
  return mailProviderFromEnv(env).name !== "none";
}

/** Sends and never throws: mail is best-effort next to the database write. */
export async function sendMail(message: MailMessage, provider: MailProvider = mailProviderFromEnv()): Promise<MailResult> {
  try {
    const result = await provider.send(message);
    if (!result.sent && result.error) console.error(`[mail] ${provider.name} failed: ${result.error}`);
    return result;
  } catch (err) {
    console.error("[mail] send threw", err);
    return { sent: false, provider: provider.name, error: String(err) };
  }
}
