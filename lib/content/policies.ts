/**
 * Built-in draft policy text. Shown until a super admin saves their own
 * version in Admin > Policies, and always labelled as a draft until published.
 *
 * Bodies use the small Markdown subset rendered by `PolicyBody`:
 * `## heading`, `### subheading`, `- list item`, `**bold**`, `[text](/path)`.
 * `{{deliveryArea}}` and `{{contact}}` are filled in from Store settings.
 */

export const POLICY_SLUGS = ["RETURNS", "SHIPPING", "TERMS", "PRIVACY"] as const;
export type PolicySlug = (typeof POLICY_SLUGS)[number];

export const POLICY_PATHS: Record<PolicySlug, string> = {
  RETURNS: "/help/returns",
  SHIPPING: "/help/shipping",
  TERMS: "/legal/terms",
  PRIVACY: "/legal/privacy",
};

export const POLICY_LABELS: Record<PolicySlug, string> = {
  RETURNS: "Returns",
  SHIPPING: "Delivery",
  TERMS: "Terms",
  PRIVACY: "Privacy",
};

/** URL segment used by the admin editor, e.g. /admin/policies/returns. */
export function policySlugFromParam(param: string): PolicySlug | null {
  const upper = param.toUpperCase();
  return (POLICY_SLUGS as readonly string[]).includes(upper) ? (upper as PolicySlug) : null;
}

export const DEFAULT_POLICIES: Record<PolicySlug, { title: string; body: string }> = {
  RETURNS: {
    title: "Returns and exchanges",
    body: `## The short version
You have **7 days** from delivery to return or exchange a watch that is unworn and complete. If something is wrong with your order, tell us within **48 hours** and we fix it at our cost.

## Check your watch at delivery
Open the box with the courier if you can. If the watch is damaged, it isn't what you ordered, or something is missing, you can refuse it on the spot and pay nothing. You can also tell us within 48 hours of delivery.

## Change of mind
You can return or exchange a watch within 7 days of delivery when:
- it hasn't been worn, sized or engraved
- the protective film, tags, box, papers and warranty card are all there
- you have your order number

Bracelets that have been shortened and engraved watches can't be returned for change of mind.

## Faulty or wrong items
If a watch arrives faulty, damaged or different from what you ordered, we collect it and send the right one, or refund you in full, including delivery. Faults that appear later are covered by the manufacturer's warranty where one is stated on the product page; contact us and we handle the claim with you.

## How to start a return
1. Contact us at {{contact}} with your order number and the reason.
2. We agree a pickup time within {{deliveryArea}}, or you can bring it to us.
3. We check the watch, usually on the same day.

## Refunds
- **Paid on delivery:** we refund in cash at pickup or by bank transfer.
- **Paid by bank transfer:** we refund to the account you paid from.

Refunds are made within **7 working days** after we receive and check the watch. The delivery fee is refunded only when the return is our mistake.

## Exchanges
You can swap for another colour or model of the same or higher price (you pay the difference). Exchanges depend on stock.`,
  },
  SHIPPING: {
    title: "Delivery",
    body: `## Where we deliver
We deliver within {{deliveryArea}} only, to the sub-city, address or landmark you give at checkout. We don't ship outside {{deliveryArea}} yet.

## Confirming your order
After you place an order we call the phone number you gave to confirm it and agree a delivery time. Please keep your phone on. If we can't reach you after **two attempts over two days**, we cancel the order and put the watch back in stock.

## At the door
- Pay on delivery orders are paid to the courier when the watch arrives.
- Bank transfer orders are delivered once the payment shows in our account.
- Check the watch before the courier leaves. See [Returns](/help/returns) for what to do if something is wrong.

## Missed deliveries
If nobody is there at the agreed time, we call to rebook. A second missed delivery may be charged the delivery fee again.

## Tracking
You get a private order link after checkout. You can also find your order any time on [Track an order](/track-order) with your order number and phone.

## Questions
Contact us at {{contact}}.`,
  },
  TERMS: {
    title: "Terms of service",
    body: `These terms cover buying from Doxa through this website. By placing an order you agree to them.

## Who we are
Doxa is an online watch store delivering in {{deliveryArea}}, Ethiopia. You can reach us at {{contact}}.

## Orders
- Placing an order is an offer to buy. The order is accepted when we confirm it by phone.
- We may decline or cancel an order, for example when an item is out of stock, a price on the site is clearly wrong, or we can't confirm the order with you. If you already paid, we refund you in full.
- You can cancel an order free of charge until it is out for delivery. Contact us with your order number.

## Prices and payment
- Prices are in Ethiopian birr (ETB) and include any taxes we are required to charge.
- The delivery fee is shown at checkout before you order and doesn't change afterwards.
- We accept the payment methods shown at checkout. Nothing is charged on this website.

## Stock
We show live stock, and checkout only accepts what is in stock. If two people order the last watch at the same moment, the first order confirmed gets it.

## Delivery and returns
Delivery is covered on [Delivery](/help/shipping) and returns on [Returns and exchanges](/help/returns). Both are part of these terms.

## Product information
We try to describe every watch accurately. Photos marked as demo or stock images are for illustration. Colours can look different on screens.

## Warranty
Where a watch comes with a manufacturer's warranty, it is stated on the product page. It doesn't cover normal wear, water damage beyond the stated rating, or repairs by anyone else.

## Liability
Nothing in these terms limits your rights under Ethiopian consumer protection law. Apart from that, our responsibility for an order is limited to the amount you paid for it.

## Changes
We may update these terms. The version shown when you placed your order applies to that order.

## Law
These terms are governed by the laws of the Federal Democratic Republic of Ethiopia, and the courts of Addis Ababa have jurisdiction.`,
  },
  PRIVACY: {
    title: "Privacy policy",
    body: `This explains what Doxa collects when you use this website and what we do with it.

## What we collect
- **When you order:** your name, phone number, optional email, sub-city and delivery address, any note you add, and what you bought.
- **When you contact us or sign up for the newsletter:** your name, email and your message.
- **In your browser:** your bag is kept in your browser's local storage, on your device only. Staff who sign in to the admin panel get a session cookie. We don't use advertising or tracking cookies.

## Why we use it
- to confirm, deliver and support your order, including calling you about it
- to answer your messages
- to send the newsletter, only if you signed up for it
- to keep records the law requires, such as sales records

We don't sell your information, and we don't use it for advertising.

## Who sees it
- our staff, to handle your order
- the courier, who gets your name, phone and address for delivery
- the services that run the site (hosting, database, image storage and, when we use one, the service that sends our emails), only to provide that service to us

## How long we keep it
Order records are kept as long as Ethiopian law requires for sales and tax records. Messages and newsletter sign-ups are kept until you ask us to remove them.

## Your choices
Every newsletter email has an unsubscribe link, or you can [unsubscribe here](/newsletter/unsubscribe). You can ask us to see, correct or delete your information at {{contact}}. Some order records can't be deleted while the law requires us to keep them.

## Security
Your data is sent over HTTPS, and only signed-in staff can see orders.

## Changes
We will update this page if anything here changes, and show the date it was last updated.`,
  },
};
