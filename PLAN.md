# Trincomalee Blood Donor Portal — Revised Project Plan (v2)

Community donor registry and outreach dashboard for Trincomalee. Stack: Next.js (App Router), Neon Postgres, Prisma, Netlify.

This replaces the original 4-page plan (`Trincomalee Blood Donor Portal - Project Plan.pdf`). The scope is unchanged. What is new: decisions made up front, privacy and abuse protection, the donor response flow, schema fixes, acceptance criteria per phase, and a staged pilot.

**Status:** Phase 0 decisions are *proposed defaults* — confirm or change them. Phases 1 to 5 are built (Phase 5 still needs the real pilot, which only you can run) in this repo (open items are listed under each phase).

---

## 0. Goal and success measures

**Goal:** a reliable, searchable registry of Trincomalee donors that enforces the 4-month cooldown, shows who is eligible and available, and lets coordinators reach matching donors fast.

| Measure | Target for the pilot |
|---|---|
| Registered, consented donors | 150 in the first 4 weeks |
| Time from new blood request to first confirmed donor | under 60 minutes in working hours |
| Share of contacted donors who respond | over 40% |
| Coordinators who can run a request without help | all of them after one walkthrough |

Targets are starting guesses. Adjust with the organizer.

## 1. Decisions (Phase 0)

| Decision | Proposed default | Why |
|---|---|---|
| ORM | **Prisma 7** with the Neon driver adapter | Typed queries, simple migrations |
| Auth | **Confirmed: admin only.** No sign-up page. Only an admin account that you create can sign in (email + password, set up by us, no third-party service) | Simplest and safest for one or a few trusted people |
| Roles | **Confirmed: one role, Admin.** The public can only use the registration page (and their own private remove link). Only an admin sees donor details, runs requests and exports CSV | Nobody else can ever see phone numbers |
| MVP messaging | **WhatsApp click-to-chat (`wa.me`) links** generated per donor, plus copy-paste text | No gateway approval or per-message cost. Every send is still logged |
| Later messaging | SMS gateway (e.g. a Sri Lankan provider) and WhatsApp Business API | Needs sender registration and template approval; do not block the pilot on it |
| Languages | English first; **Tamil and Sinhala** form text in Phase 2 if translations are ready, otherwise Phase 6 | Many Trincomalee donors will prefer Tamil or Sinhala |
| Data owner | A named organizer or organization | Needed for consent text and deletion requests |
| Eligibility rules | Get written criteria from the National Blood Transfusion Service; until then use: age 18–60, weight ≥ 50 kg, 4 months since last donation, self-declared good health | **Confirm before launch** — these are placeholders |

## 2. Data model

Fixes versus the original plan:

- **Enums** for blood group, urgency, request status, channel, response status, roles.
- **`areas` lookup table** seeded with Trincomalee's 11 divisional secretariats, so the locality filter works.
- **`coordinators` table**, so `recorded_by` and `created_by` have something to point to.
- **`donors`**: E.164 phone (`+94…`, checked by a database constraint), `date_of_birth`, consent timestamp and version, health self-declaration timestamp, phone-verified timestamp, `withdrawn_at` (donors can leave). `eligible_from` is `NULL` for first-time donors, meaning eligible now.
- **Index** on `(blood_group, is_available, eligible_from)`: equality columns first, range column last.
- **`outreach_logs`**: `UNIQUE (request_id, donor_id)` so a donor cannot be contacted twice for one request; a `response_token` for the donor reply link.
- **`blood_requests`**: `needed_by`, contact name/phone, `created_by_id`, check that `units_needed > 0`.
- **`audit_logs`**: who viewed the donor list, exported CSV, recorded a donation.
- All dates are Postgres `DATE` and are calculated in the **Asia/Colombo** timezone. "4 months" clamps to the end of a shorter month (31 Oct + 4 months = 28/29 Feb).

## 3. Phases

Each phase ends with acceptance criteria that someone can check by hand.

### Phase 0 — Decisions and prerequisites (before week 1)
- Confirm the decisions in section 1.
- Get written donor criteria from the National Blood Transfusion Service.
- Draft the consent text (what is stored, who sees it, how to withdraw), and check it against Sri Lanka's Personal Data Protection Act.
- Create the Neon project, with `main` and `dev` branches, and the Netlify site.

**Done when:** decisions signed off, consent text approved, Neon and Netlify accounts exist.

### Phase 1 — Setup and database *(built)*
- Next.js app, Prisma schema, initial migration with extra database constraints, seed for areas.
- Helper code with tests: phone normalization, 4-month eligibility date.
- `.env.example` with pooled `DATABASE_URL` and direct `DIRECT_URL`; `netlify.toml`; `/api/health` check.

**Done when:** `npm test` passes, `npm run build` passes, and (once Neon URLs are set) `npm run db:migrate` and `npm run db:seed` succeed and `/api/health` reports the database as reachable.

### Phase 2 — Donor intake and cooldown logic (week 2) *(built, see notes)*
- Mobile-friendly public form: name, phone, blood group, area (dropdown), date of birth, last donation date, health self-declaration, consent checkbox.
- Server-side validation, phone normalization, duplicate phone handling (friendly message, no data leak).
- Abuse protection: a hidden trap field and a per-IP rate limit. **No CAPTCHA and no SMS phone verification in this version** (decided out of scope; revisit only if fake sign-ups become a problem).
- Withdrawal link: a donor can remove their record.
- English form; Tamil/Sinhala if translations are ready.

**Built:** form, server-side validation, duplicate-phone handling, honeypot and per-IP rate limit, a private status page and one-tap removal. **Out of scope for this version:** CAPTCHA and SMS phone verification. **Still open:** Tamil and Sinhala text (needs reviewed translations). Removal deletes the donor row and their history; the `withdrawn_at` column is unused for now.

**Done when:** a new donor can register from a phone in under 2 minutes; a duplicate phone is rejected; a first-time donor is eligible immediately; a donor who gave blood 3 months ago shows as cooling down; a donor can withdraw and no longer appears.

### Phase 3 — Organizer dashboard and auth (week 3) *(built, see notes)*
- Admin-only sign-in (no sign-up page, no other roles).
- Dashboard: counts by blood group, filters (blood group, eligible/cooldown, availability, area), donor table.
- One-click **Record Donation**: writes `donation_logs`, updates `last_donation_date` and `eligible_from` in one transaction.
- Audit log entries for viewing the donor list and recording donations.
- Quick-entry form for the admin to add donors by hand.

**Built:** admin-only sign-in (email + password, scrypt hash, signed 7-day cookie, rate-limited), a proxy plus a per-page and per-action check, a dashboard with ready counts per blood group, search and filters (area, status), 50-per-page paging, two-tap Record Donation, an availability switch, an Add donor form, and an audit log (login, failed login, list views, donations, added donors). **Not built on purpose:** a screen to read the audit log, and a way to add more admins from the website (use `npm run admin:create`).

**Done when:** an unauthenticated visitor cannot see any donor data; filters answer in under 1 second on 5,000 test donors; Record Donation moves a donor into cooldown for exactly 4 months.

### Phase 4 — Blood requests and outreach (week 4, with buffer) *(built, see notes)*
- New Blood Request form (blood group, units, location, urgency, needed-by, contact).
- Matching list: eligible, available, not withdrawn, not already contacted for this request, not contacted too recently (frequency cap).
- Send via `wa.me` links with a prepared message; each send is logged to `outreach_logs`.
- **Donor reply link:** "I can come" / "I can't" updates `response_status`; coordinators see responses live.
- Request status: open → fulfilled / cancelled.

**Built:** admin-only request form, request list, a request page with progress (can come / waiting / can’t), the matching list (same blood group, ready now, not yet messaged for this request, not messaged for anything in the last 3 days), "Send on WhatsApp" (logs first, then opens WhatsApp with the message ready, the donor’s private reply link inside), "Send again" (reuses the same log, so no duplicate), a public donor reply page that shows the hospital and who to ask for after a yes, and Mark fulfilled / Cancel / Reopen. Replies appear on the request page by themselves (it refreshes every 15 seconds while open). **Choices to confirm:** exact blood-group match only (no O− for everyone fallback); a 3-day contact limit; WhatsApp is opened by the admin one donor at a time (nothing is sent automatically).

**Done when:** a coordinator can create a request for O-, see only matching donors, contact them, and see a donor's "yes" reflected on the request within seconds; the same donor cannot be logged twice for one request.

### Phase 5 — Hardening, export and pilot (week 5) *(built, pilot pending)*
- CSV export, admin only, with formula-injection protection, logged in `audit_logs`.
- Edge-case tests: duplicate phones in different formats, rare blood groups, month-end rollovers, small screens.
- Production env vars on Netlify; separate Neon branch for deploy previews; confirm the backup window on the Neon plan.
- Backup/fallback: a documented offline procedure if the site or SMS fails.
- **Staged pilot:** 1 coordinator and about 30 donors for one week, fix issues, then widen.

**Built:** admin-only CSV download (current filters, formula-injection protection, byte-order mark for Tamil/Sinhala, no date of birth or private links, every download in the audit log); security headers (no referrer, no framing, private pages never cached); edge-case tests (all 8 groups, Tamil/Sinhala names, phone look-alikes, leap day and month-ends, hostile spreadsheet text); [DEPLOY.md](DEPLOY.md), [FALLBACK.md](FALLBACK.md) and [PILOT.md](PILOT.md). **Still yours:** deploy, run the pilot, and confirm the Neon backup window.

**Done when:** pilot feedback is collected and the top issues are fixed; export tested by an admin; fallback procedure written.

### Phase 6 — Later (not in the MVP)
- SMS gateway and WhatsApp Business API.
- "You are eligible again" reminders to donors.
- Blood bank integration and reporting.
- Tamil/Sinhala (if not done in Phase 2).

## 4. Risks and fallbacks

| Risk | Impact | Mitigation |
|---|---|---|
| SMS/WhatsApp gateway approval is slow | Phase 4 slips | MVP uses `wa.me` links, which need no approval |
| Self-reported donation dates are wrong | A donor is contacted too early | Coordinator confirms on first contact; "verified" flag set when recorded by a coordinator |
| Spam or fake registrations | Dirty registry | Hidden trap field, per-IP rate limit, admin can remove donors. CAPTCHA and SMS verification only if this becomes a real problem |
| Donor data leak | Serious harm to donors and trust | Auth on everything, audit log, admin-only export, no phone numbers in public pages |
| Neon or Netlify outage | Coordinators cannot reach donors | Admin-only CSV export kept offline by the organizer |
| Donor fatigue | Donors stop responding | Frequency cap on outreach per donor |

## 5. Deployment checklist

- `DATABASE_URL` = Neon **pooled** connection string (`-pooler`), used by the app.
- `DIRECT_URL` = Neon **direct** connection string, used only for migrations.
- Separate Neon branch for Netlify deploy previews; production data is never used in previews.
- Run migrations with `npm run db:deploy` against the direct URL, not from the serverless build.
- Check Neon's point-in-time recovery window for your plan before relying on it.
- Secrets (auth secret and any future gateway keys) only in Netlify environment variables.
