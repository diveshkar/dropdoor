# Trincomalee Blood Donor Portal

Community donor registry and outreach dashboard. Next.js (App Router) · Neon Postgres · Prisma 7 · Netlify.

The full roadmap is in [PLAN.md](PLAN.md). **Phases 1 (setup), 2 (donor intake), 3 (admin dashboard) 4 (blood requests and outreach) and 5 (export and hardening) are done**. Next: deploy with [DEPLOY.md](DEPLOY.md), keep [FALLBACK.md](FALLBACK.md) printed, and run the pilot in [PILOT.md](PILOT.md). Design decisions are in [DESIGN.md](DESIGN.md).

## Setup

1. In Neon, create a project with a `main` branch and a `dev` branch.
2. Copy `.env.example` to `.env` and paste in both connection strings
   (`DATABASE_URL` = pooled, `DIRECT_URL` = direct).
3. Install, create the tables and load the area list:

```powershell
npm install
npm run db:deploy
npm run db:seed
```

4. Create the admin account. You type the password yourself; it is hidden, never saved, and stored only as a hash:

```powershell
npm run admin:create
```

Passwords need 8+ characters and cannot contain the email name or common words. Run the same command again to reset the password.

5. Make sure `.env` has `AUTH_SECRET` (a long random string; see `.env.example`). Set the same variable in Netlify.

6. Optional: set `SITE_URL` (for example `https://donors.example.lk`) so the reply links in WhatsApp messages always use your real address. If it is empty, the address of the current request is used.

7. Start the app and check the database connection:

```powershell
npm run dev
```

Open http://localhost:3000/api/health. It should return `{"ok":true,"database":"up"}`.

## Pages

| Path | What it is |
|---|---|
| `/` | Public donor registration form |
| `/me/<private token>` | The donor's own status page and the remove button (link is shown once, right after registering) |
| `/removed` | Confirmation after removal |
| `/admin/login` | Admin sign-in (the only way in) |
| `/admin` | Admin dashboard: ready counts, search, filters, Record Donation; tick donors to delete, mark available or unavailable, or line them up for a request |
| `/admin/donors/new` | Admin adds a donor by hand |
| `/admin/donors/[id]` | Admin edits or deletes a donor; correcting the last donation date undoes a wrong record |
| `/admin/requests` | Admin: all blood requests, open first |
| `/admin/requests/new` | Admin: create a blood request |
| `/admin/requests/[id]` | Admin: matching donors, send to one or several (one tap each), replies, record a donation, close the request |
| `/admin/export` | Admin: donor list as CSV (uses the dashboard filters; logged) |
| `/r/[token]` | A donor’s private reply page ("Yes, I can come" / "No"), reached from the WhatsApp message |
| `/api/health` | Database check |

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Dev server |
| `npm test` | Unit tests (phone formats, 4-month cooldown, Asia/Colombo dates) |
| `npm run build` | Generate the Prisma client and build for production |
| `npm run db:deploy` | Apply migrations (uses `DIRECT_URL`) |
| `npm run db:migrate` | Create a new migration while developing |
| `npm run db:seed` | Seed Trincomalee areas |
| `npm run admin:create` | Create the admin or reset its password |
| `npm run db:studio` | Browse the data |

## Notes

- Migrations run against the **direct** Neon URL, never the pooled one, and never during the Netlify build.
- `prisma/migrations/*_init/migration.sql` ends with hand-written CHECK constraints (E.164 phone, cooldown dates, units > 0). Keep them when regenerating.
- Calendar dates are computed in `Asia/Colombo`; see `src/lib/eligibility.ts`.
