# Going live (Netlify + Neon)

Do these in order. Tick each box as you go.

## 1. Database (Neon)
- [ ] Use a **separate Neon project or branch for production**. Do not point deploy previews at it.
- [ ] Copy two connection strings from Neon:
  - **Pooled** (host contains `-pooler`) goes in `DATABASE_URL`. The website uses this one.
  - **Direct** (no `-pooler`) goes in `DIRECT_URL`. Only migrations use this one, from your own computer.
- [ ] In both strings use `sslmode=verify-full` instead of `sslmode=require` (this removes a warning from the `pg` library and checks the server's identity).
- [ ] Check the **backup / restore window** on your Neon plan (Project, Settings). Write down how far back you can restore. If it is short, schedule the monthly CSV export (step 5) as your own backup.

## 2. Create the tables and the admin (from your computer, once)
Put the **production** strings in `.env` (or set them for this one command), then:

```powershell
npm run db:deploy
npm run db:seed
npm run admin:create
```

`db:deploy` applies migrations. `db:seed` adds the 11 Trincomalee areas. `admin:create` makes the one admin account; you type the password yourself.
Afterwards, put your development strings back in `.env` so you never test against real donors.

## 3. Website (Netlify)
- [ ] Add the site from your Git repository. The build command is already in `netlify.toml` (`npm run build`).
- [ ] Site settings, Environment variables. Add all four:

| Name | Value |
| --- | --- |
| `DATABASE_URL` | Neon **pooled** string |
| `AUTH_SECRET` | a long random string, **different from your local one**. Make one with `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"` |
| `SITE_URL` | the real address, for example `https://donors.example.lk` (used in the WhatsApp reply links) |
| `DIRECT_URL` | optional on Netlify; only needed if you run migrations there |

- [ ] Do **not** add a `NEXT_PUBLIC_` prefix to any of these. Anything with that prefix is sent to every visitor.
- [ ] Deploy. Then open `/api/health` (should say the database is reachable) and `/admin/login`.
- [ ] Enable HTTPS and set the custom domain. Netlify does this for you.

## 4. Check it like a stranger would
Open a private browser window and confirm each of these:
- [ ] `/` shows the registration form.
- [ ] `/admin` sends you to the sign-in page. `/admin/export` does too.
- [ ] Register one test donor on a phone, open the private link you get, then remove the test donor.
- [ ] Sign in as the admin. The donor list, a request, and a WhatsApp message link all work. The reply link in the message opens on a phone and starts with your real `SITE_URL`.
- [ ] Sign out. The back button does not show donor data.

## 5. Keep a copy of the list
- Once a month (and before any big change), sign in and press **Download these donors as a spreadsheet (CSV)** at the bottom of the donor list.
- Keep that file somewhere private, such as an encrypted drive. It contains names and phone numbers. Delete old copies.
- The CSV is also what you use to work by phone when the site is down (see [FALLBACK.md](FALLBACK.md)).

## 6. Known limits (honest list)
- **Sign-in attempt limits are per server instance.** Netlify can run several instances, so an attacker gets a few attempts on each. A strong admin password is the real protection. Use a long one and do not reuse it elsewhere.
- **No second sign-in step (2FA).** Add one before the admin account protects thousands of donors.
- **No page-security policy (CSP) header.** Next.js needs a per-request setup for it. Other headers (no referrer, no framing, no caching of private pages) are on.
- **Messages are sent by hand.** The admin taps send in WhatsApp for each donor. There is no automatic sending in this version.
- **Donor data rules are placeholders** (age 18 to 60, 50 kg, consent wording). Replace them with the official criteria and approved wording before launch.
