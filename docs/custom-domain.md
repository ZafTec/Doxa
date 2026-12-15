# Attaching a custom domain

The app has no domain baked into code. Everything that needs the public address
reads it at build time from `lib/seo/config.ts`:

1. `NEXT_PUBLIC_SITE_URL`, when set (for example `https://doxa.et`).
2. Otherwise Vercel's production domain (`VERCEL_PROJECT_PRODUCTION_URL`), which is
   `doxa-pi.vercel.app` today and becomes your domain once it is the primary one.

Canonical links, the sitemap, robots.txt and Open Graph tags all come from it. Google
sign-in builds its redirect URI from the address the admin is actually on, so it works
on every attached domain as long as that URI is allowed in Google Cloud.

## Steps

1. **Buy or pick the domain** (for example `doxa.et` or `shopdoxa.com`).
2. **Add it in Vercel:** project `doxa` → Settings → Domains → Add. Add both the apex
   (`doxa.et`) and `www.doxa.et`, and let Vercel redirect `www` to the apex.
3. **DNS at your registrar**, as Vercel shows on the Domains page. Usually:
   - apex: `A` record `@` → `76.76.21.21`
   - www: `CNAME` `www` → `cname.vercel-dns.com`
   Or move the domain's nameservers to Vercel. HTTPS certificates are issued automatically.
4. **Make it the primary production domain** in the same Domains page.
5. **Site URL:** either delete `NEXT_PUBLIC_SITE_URL` in Settings → Environment Variables
   (the app then follows the primary domain by itself), or set it to `https://your-domain`.
   Redeploy main so the new address is built in.
6. **Google sign-in:** Google Cloud Console → APIs & Services → Credentials → the OAuth
   client → add `https://your-domain/api/auth/google/callback` to Authorized redirect URIs.
   Keep the `doxa-pi.vercel.app` one until you stop using that address.
   (`GOOGLE_CALLBACK_URL` is only needed to force one fixed URI.)
7. **Repo homepage:** update the website link on GitHub and the live link in README.
8. **Check:** open `https://your-domain/sitemap.xml` and `/robots.txt` and confirm they list
   the new domain, sign in to `/admin` with Google, and place a test order.

Nothing in the database stores the domain, so old orders' private links keep working on
the new address (`/order/<number>?t=...`).
