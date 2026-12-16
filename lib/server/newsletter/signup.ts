import "server-only";
import type { PrismaClient } from "@/prisma/generated/client";
import type { NewsletterSource } from "@/lib/content/newsletter";
import { mailConfigured, sendMail } from "@/lib/server/mail";
import { newsletterConfirmEmail } from "@/lib/server/mail/templates";
import { subscribe, type SubscribeResult } from "./service";

/**
 * Records a sign-up and, when an email provider is set, sends the double
 * opt-in confirmation. Without a provider it's single opt-in: the shopper is
 * subscribed straight away and told so on the page.
 */
export async function signUpForNewsletter(
  prisma: PrismaClient,
  input: { email: string; source: NewsletterSource },
): Promise<SubscribeResult> {
  const doubleOptIn = mailConfigured();
  const result = await subscribe(prisma, input, { doubleOptIn });
  if (result.confirmToken) {
    await sendMail(newsletterConfirmEmail(result.email, result.confirmToken, result.unsubscribeToken));
  }
  return result;
}
