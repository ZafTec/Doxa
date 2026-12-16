# Email

Doxa sends three kinds of email, all optional and all off until a provider is set:

| Email | When | To |
| --- | --- | --- |
| Newsletter confirmation | Someone signs up (footer, newsletter page, contact page, checkout box, contact form box) | The subscriber |
| New contact message | Someone sends the contact form | The contact email in Admin > Store settings |
| Newsletter issues | Not built yet; send them from your email tool with the CSV export | Subscribed people only |

## Turning it on

1. Create an account with an email provider. The code ships with [Resend](https://resend.com)
   (HTTP API, no SDK). Its free tier covers a small store.
2. Verify your sending domain there (it needs a domain you own; see `custom-domain.md`).
3. In Vercel > Project > Settings > Environment Variables, set:
   - `RESEND_API_KEY` = the API key
   - `MAIL_FROM` = `Doxa <hello@your-domain.com>` (an address on the verified domain)
4. Redeploy.

From then on the newsletter is **double opt-in**: new sign-ups wait as "Waiting for
confirmation" until they click the link in the email (links last 7 days). Without a
provider it's single opt-in: people are subscribed straight away and told so on the page.
Either way the consent wording, source and time are stored with each subscriber.

## Using another provider

`lib/server/mail/index.ts` has a `MailProvider` interface with one method, `send`. Add a
class for the provider, pick it in `mailProviderFromEnv`, and document its env vars here.

## Sending a newsletter

Admin > Subscribers > Export CSV (super admins) gives everyone matching the filters, with
consent records. Filter to **Subscribed** before exporting for a send. Every email must
carry an unsubscribe link. Bulk tools add their own; if you send through this app later,
use `unsubscribeHeaders()` from `lib/server/mail/templates.ts` and link to
`/newsletter/unsubscribe?token=<unsubscribeToken>`.

Unsubscribes made in another tool don't flow back here. Remove or mark those people here
too, or they'll be exported again.
