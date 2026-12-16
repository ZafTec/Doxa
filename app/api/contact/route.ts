import { NextResponse } from "next/server";
import { db } from "@/lib/server/db";
import { badRequest, handler, parseBody } from "@/lib/server/http";
import { contactSchema, saveContactMessage } from "@/lib/server/inbox/service";
import { enforceRateLimit, RATE_LIMITS } from "@/lib/server/rate-limit";
import { clientIp, hashIp } from "@/lib/server/request";
import { signUpForNewsletter } from "@/lib/server/newsletter/signup";
import { getStoreSettings } from "@/lib/server/settings/service";
import { sendMail } from "@/lib/server/mail";
import { contactNoticeEmail } from "@/lib/server/mail/templates";

/** Public: contact form. Messages land in Admin > Messages. */
export const POST = handler(async (request: Request) => {
  const input = await parseBody(request, contactSchema);
  if (input.website) throw badRequest("Message could not be sent");
  const prisma = db();
  await enforceRateLimit(prisma, RATE_LIMITS.contact, hashIp(clientIp(request)));

  const message = await saveContactMessage(prisma, input);

  let newsletter: "confirm_email" | "subscribed" | null = null;
  if (input.newsletterOptIn) {
    newsletter = (await signUpForNewsletter(prisma, { email: input.email, source: "CONTACT_FORM" })).outcome;
  }

  // Heads-up to the store inbox when email sending is set up. Best-effort.
  const { contactEmail } = await getStoreSettings(prisma);
  if (contactEmail) await sendMail(contactNoticeEmail(contactEmail, message));

  return NextResponse.json({ ok: true, newsletter }, { status: 201 });
});
