# Order notifications (SMS and email)

Customers get an update when their order is placed and each time it moves on:

| Template | When | Says |
| --- | --- | --- |
| `ORDER_PLACED` | Checkout succeeds | Order number, total, "we'll call to confirm" (or the bank transfer reference) |
| `ORDER_CONFIRMED` | Staff mark it Confirmed | Confirmed, plus the expected delivery days when set |
| `ORDER_OUT_FOR_DELIVERY` | Staff mark it Out for delivery | On its way, plus "have ETB X ready" for unpaid cash on delivery |
| `ORDER_DELIVERED` | Staff mark it Delivered | Delivered, thank you |
| `ORDER_CANCELLED` | Staff cancel it | Cancelled, plus a refund line when it was paid |

Every message leads with the order number and links to the customer's private order
page. A message staff type when changing the status ("Reason, for the customer") is added
to the text and shown on the order's timeline.

SMS goes to the checkout phone. Email goes only when the customer gave an address.

## Today: nothing is sent

No provider is connected. Each message is rendered and written to the `NotificationLog`
table with status **Logged, not sent**. Staff see them on each order page and at
**Admin > Notifications**, with the full text. Use that to review the wording before
turning anything on.

## How it fits together

- `lib/server/notify/templates.ts`: the five templates, as pure functions that return the
  SMS text and the email (subject, text, html). Edit the wording here.
- `lib/server/notify/providers.ts`: the `SmsProvider` and `EmailProvider` interfaces, the
  log-only providers, and `smsProviderFromEnv()`.
- `lib/server/notify/dispatch.ts`: loads the order, renders the template, calls each
  channel and writes one `NotificationLog` row per attempt. A template that was already
  sent or logged for an order is skipped, so a retried request can't message a customer
  twice. Failures are logged with status **Failed** and can be retried. It never throws.
- `lib/server/notify/index.ts`: `notifyOrder()`, which picks providers from env. Routes
  call it inside `after()` so the response never waits on a gateway:
  `app/api/order/route.ts` (placed) and `app/api/admin/order/[id]/route.ts` (status changes).

## Turning on email

Email reuses the store's mail setup in `docs/email.md` (Resend today).

1. Set `RESEND_API_KEY` and `MAIL_FROM` as that doc describes.
2. Set `NOTIFY_EMAIL_PROVIDER=mail` in Vercel's environment variables.
3. Redeploy. New emails show as **Sent** (or **Failed** with the provider's error).

## Turning on SMS

Pick a gateway that delivers to Ethiopian numbers (for example a local aggregator such as
AfroMessage or GeezSMS, or Africa's Talking / Twilio where they cover Ethio telecom and
Safaricom Ethiopia). Then:

1. Add a class in `lib/server/notify/providers.ts`:

   ```ts
   export class AcmeSmsProvider implements SmsProvider {
     name = "acme";
     constructor(private apiKey: string, private sender: string) {}
     async send({ to, text }: OutboundSms): Promise<DeliveryResult> {
       const res = await fetch("https://api.acme.example/sms", {
         method: "POST",
         headers: { Authorization: `Bearer ${this.apiKey}`, "Content-Type": "application/json" },
         body: JSON.stringify({ to, from: this.sender, text }),
       });
       if (!res.ok) return { status: "FAILED", provider: this.name, error: `${res.status} ${await res.text()}` };
       const data = (await res.json()) as { id?: string };
       return { status: "SENT", provider: this.name, id: data.id };
     }
   }
   ```

2. Pick it in `smsProviderFromEnv()` when `NOTIFY_SMS_PROVIDER=acme`, reading its key and
   sender name from env (never hard-code them).
3. Set `NOTIFY_SMS_PROVIDER` and the provider's variables in Vercel, then redeploy.

Phones are stored as `+2519XXXXXXXX` (E.164), which gateways expect. Keep messages short:
the order link makes most of them two SMS segments.

## Environment variables

| Variable | Values | Default |
| --- | --- | --- |
| `NOTIFY_SMS_PROVIDER` | `log` (add yours) | `log` |
| `NOTIFY_EMAIL_PROVIDER` | `log`, `mail` | `log` |

Unknown values fall back to `log` with a warning in the server logs.

## Later

- Messages with no status change ("Post for customer" on the order page) show on the
  timeline but send nothing yet. Add a template if you want those to go out too.
- A "resend" button on a failed row, and delivery receipts from the gateway, would plug
  into `NotificationLog` (it already stores the provider's message id).
