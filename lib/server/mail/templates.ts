import "server-only";
import { absoluteUrl } from "@/lib/seo/config";
import type { MailMessage } from "./index";

const escape = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Every newsletter email carries a visible unsubscribe link plus RFC 8058 one-click headers. */
export function unsubscribeHeaders(unsubscribeToken: string): Record<string, string> {
  const url = absoluteUrl(`/api/newsletter/unsubscribe?token=${encodeURIComponent(unsubscribeToken)}`);
  return { "List-Unsubscribe": `<${url}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" };
}

export function newsletterConfirmEmail(to: string, confirmToken: string, unsubscribeToken: string): MailMessage {
  const confirmUrl = absoluteUrl(`/api/newsletter/confirm?token=${encodeURIComponent(confirmToken)}`);
  const unsubscribeUrl = absoluteUrl(`/newsletter/unsubscribe?token=${encodeURIComponent(unsubscribeToken)}`);
  return {
    to,
    subject: "Confirm your Doxa newsletter sign-up",
    text: [
      "Thanks for signing up to the Doxa newsletter.",
      "",
      "Please confirm your email address:",
      confirmUrl,
      "",
      "If you didn't sign up, ignore this email and you won't hear from us.",
      "",
      `Unsubscribe: ${unsubscribeUrl}`,
    ].join("\n"),
    html: `<p>Thanks for signing up to the Doxa newsletter.</p>
<p><a href="${escape(confirmUrl)}">Confirm your email address</a></p>
<p>If you didn't sign up, ignore this email and you won't hear from us.</p>
<p style="color:#71717a;font-size:12px"><a href="${escape(unsubscribeUrl)}">Unsubscribe</a></p>`,
    headers: unsubscribeHeaders(unsubscribeToken),
  };
}

export function contactNoticeEmail(
  to: string,
  m: { id: string; name: string; email: string; subject: string; message: string; orderNumber: string | null },
): MailMessage {
  const adminUrl = absoluteUrl(`/admin/messages/${m.id}`);
  return {
    to,
    replyTo: m.email,
    subject: `New message: ${m.subject}`,
    text: [
      `From: ${m.name} <${m.email}>`,
      m.orderNumber ? `Order: ${m.orderNumber}` : null,
      "",
      m.message,
      "",
      `Open in admin: ${adminUrl}`,
    ]
      .filter((l) => l !== null)
      .join("\n"),
  };
}
