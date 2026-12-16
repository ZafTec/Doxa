/**
 * Newsletter wording, kept in one place because the exact text a subscriber
 * agreed to is stored with their record (consentText). Change the words here
 * and new sign-ups record the new version.
 */

export const NEWSLETTER_SOURCES = [
  "FOOTER",
  "NEWSLETTER_PAGE",
  "CONTACT_PAGE",
  "CONTACT_FORM",
  "CHECKOUT",
  "ADMIN",
] as const;
export type NewsletterSource = (typeof NEWSLETTER_SOURCES)[number];

export const NEWSLETTER_SOURCE_LABELS: Record<NewsletterSource, string> = {
  FOOTER: "Footer",
  NEWSLETTER_PAGE: "Newsletter page",
  CONTACT_PAGE: "Contact page",
  CONTACT_FORM: "Contact form box",
  CHECKOUT: "Checkout box",
  ADMIN: "Added by staff",
};

export const SUBSCRIBER_STATUSES = ["PENDING", "SUBSCRIBED", "UNSUBSCRIBED"] as const;
export type SubscriberStatus = (typeof SUBSCRIBER_STATUSES)[number];

export const SUBSCRIBER_STATUS_LABELS: Record<SubscriberStatus, string> = {
  PENDING: "Waiting for confirmation",
  SUBSCRIBED: "Subscribed",
  UNSUBSCRIBED: "Unsubscribed",
};

/** Shown under sign-up forms; submitting the form is the consent. */
export const NEWSLETTER_FORM_CONSENT =
  "Email me new arrivals, restocks and occasional offers from Doxa. About twice a month. Unsubscribe any time.";

/** Label of the unticked box at checkout and on the contact form. */
export const NEWSLETTER_CHECKBOX_CONSENT =
  "Also email me new arrivals, restocks and occasional offers. Unsubscribe any time.";

export function consentTextFor(source: NewsletterSource): string {
  return source === "CHECKOUT" || source === "CONTACT_FORM" ? NEWSLETTER_CHECKBOX_CONSENT : NEWSLETTER_FORM_CONSENT;
}
