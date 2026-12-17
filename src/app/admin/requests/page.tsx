import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdminShell } from "@/components/admin-shell";
import { PlusIcon } from "@/components/icons";
import { PageHeader } from "@/components/page-header";
import { GroupBadge, Progress, RequestStatusPill, tally, UrgencyPill } from "@/components/request-bits";
import { audit } from "@/lib/audit";
import { requireAdmin } from "@/lib/auth";
import { BLOOD_GROUPS } from "@/lib/blood-groups";
import { readyWhere } from "@/lib/dashboard";
import { getDb } from "@/lib/db";
import { todayInColombo } from "@/lib/eligibility";
import { formatPhone } from "@/lib/format";
import { formatDateTime } from "@/lib/outreach";

export const metadata: Metadata = { title: "Blood requests" };

const STEPS = [
  ["Create the request", "Blood group, units, hospital and by when."],
  ["Send it on WhatsApp", "Tick the ready donors. The message is written for you."],
  ["Watch the replies", "Each donor answers yes or no from their own link."],
  ["Record and close", "Record who gave blood, then mark the request fulfilled."],
];

export default function Page() {
  return (
    <AdminShell>
      <PageHeader
        title="Blood requests"
        actions={
          <Link href="/admin/requests/new" className="button button-small">
            <PlusIcon size={18} />
            New request
          </Link>
        }
      />
      <Suspense fallback={<p className="hint">Loading requests…</p>}>
        <Requests />
      </Suspense>
    </AdminShell>
  );
}

const groupLabel = (value: string) => BLOOD_GROUPS.find((g) => g.value === value)?.label ?? "";
const unitsText = (n: number) => `${n} ${n === 1 ? "unit" : "units"}`;

async function Requests() {
  const admin = await requireAdmin();
  const db = getDb();

  // Open requests first (the database sorts the status in that order), newest first within each.
  const [requests, readyCounts] = await Promise.all([
    db.bloodRequest.findMany({
      orderBy: [{ status: "asc" }, { createdAt: "desc" }],
      take: 50,
      select: {
        id: true,
        bloodGroup: true,
        unitsNeeded: true,
        hospitalOrLocation: true,
        urgency: true,
        status: true,
        neededBy: true,
        createdAt: true,
        outreach: {
          orderBy: { respondedAt: "asc" },
          select: { responseStatus: true, donor: { select: { fullName: true, phone: true } } },
        },
      },
    }),
    db.donor.groupBy({ by: ["bloodGroup"], where: readyWhere(todayInColombo()), _count: { _all: true } }),
  ]);
  const open = requests.filter((r) => r.status === "OPEN");
  const closed = requests.filter((r) => r.status !== "OPEN");
  const readyBy = new Map(readyCounts.map((c) => [c.bloodGroup, c._count._all]));

  // The open rows name the donors who are coming, so seeing them is logged like any other donor view.
  if (open.length > 0) await audit(admin.id, "VIEW_REQUEST_LIST", { open: open.length });

  return (
    <div className="flex flex-col gap-6">
      {open.length > 0 ? (
        <section aria-label="Open requests" className="flex flex-col gap-3">
          {open.map((r) => {
            const t = tally(r.outreach);
            const coming = r.outreach.filter((o) => o.responseStatus === "ACCEPTED");
            return (
              <article
                key={r.id}
                className="card grid gap-5 p-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,4fr)_minmax(0,5fr)_auto] lg:items-center lg:gap-8"
              >
                <div className="flex items-center gap-4">
                  <GroupBadge label={groupLabel(r.bloodGroup)} size="lg" />
                  <div className="flex min-w-0 flex-col items-start gap-0.5">
                    <h2 className="font-display text-xl font-bold leading-tight">
                      {unitsText(r.unitsNeeded)} at {r.hospitalOrLocation}
                    </h2>
                    <span className="text-sm text-muted">
                      {r.neededBy ? `Needed by ${formatDateTime(r.neededBy)}` : `Asked ${formatDateTime(r.createdAt)}`}
                    </span>
                    {r.neededBy && r.neededBy < new Date() ? (
                      <span className="pill pill-critical">Time passed</span>
                    ) : (
                      <UrgencyPill urgency={r.urgency} />
                    )}
                  </div>
                </div>
                <div className="flex flex-col gap-2">
                  <Progress done={t.yes} total={r.unitsNeeded} />
                  <span className="text-sm text-muted">
                    {t.total === 0 ? "Nobody messaged yet" : `${t.waiting} waiting, ${t.no} can’t come`}
                  </span>
                </div>
                <div className="min-w-0 text-[0.9375rem]">
                  <h3 className="text-sm text-muted">Coming</h3>
                  {coming.length === 0 ? (
                    <p>Nobody has said yes yet.</p>
                  ) : (
                    <ul>
                      {coming.slice(0, 3).map((o) => (
                        <li key={o.donor.phone} className="flex flex-wrap justify-between gap-x-4">
                          <span className="font-semibold">{o.donor.fullName}</span>
                          <a href={`tel:${o.donor.phone}`} className="underline decoration-line-strong underline-offset-4">
                            {formatPhone(o.donor.phone)}
                          </a>
                        </li>
                      ))}
                      {coming.length > 3 && <li className="text-muted">and {coming.length - 3} more</li>}
                    </ul>
                  )}
                </div>
                <Link href={`/admin/requests/${r.id}`} className="button button-small justify-self-start lg:justify-self-end">
                  Open
                </Link>
              </article>
            );
          })}
        </section>
      ) : (
        <p className="card p-5">
          <strong>No open requests.</strong> <span className="text-muted">Start one when a hospital needs blood.</span>
        </p>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        {closed.length > 0 ? (
          <section aria-labelledby="closed-heading" className="card overflow-hidden">
            <h2 id="closed-heading" className="font-display border-b border-line px-5 py-4 text-lg font-bold tracking-tight">
              Closed requests
            </h2>
            <ul>
              {closed.map((r) => (
                <li key={r.id} className="border-b border-line last:border-b-0">
                  <Link
                    href={`/admin/requests/${r.id}`}
                    className="grid grid-cols-[3rem_minmax(0,1fr)_auto] items-center gap-x-4 px-5 py-3 hover:bg-paper/70"
                  >
                    <span className="font-display text-lg font-bold text-blood">{groupLabel(r.bloodGroup)}</span>
                    <span className="flex min-w-0 flex-col">
                      <span className="truncate font-semibold">{r.hospitalOrLocation}</span>
                      <span className="text-sm text-muted">
                        {tally(r.outreach).yes} of {unitsText(r.unitsNeeded)} confirmed, asked {formatDateTime(r.createdAt)}
                      </span>
                    </span>
                    <RequestStatusPill status={r.status} />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : (
          <section aria-labelledby="how-heading" className="card flex flex-col gap-4 p-5">
            <h2 id="how-heading" className="font-display text-lg font-bold tracking-tight">
              How a request works
            </h2>
            <ol className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
              {STEPS.map(([title, text], i) => (
                <li key={title} className="flex flex-col gap-1 border-t-4 border-harbour pt-3">
                  <span className="font-semibold">
                    {i + 1}. {title}
                  </span>
                  <span className="text-[0.9375rem] text-muted">{text}</span>
                </li>
              ))}
            </ol>
          </section>
        )}

        <section aria-labelledby="stock-heading" className="card flex flex-col gap-4 p-5">
          <h2 id="stock-heading" className="font-display text-lg font-bold tracking-tight">
            Donors ready now
          </h2>
          <ul className="grid grid-cols-4 gap-2.5">
            {BLOOD_GROUPS.map((g) => (
              <li key={g.value}>
                <Link
                  href={`/admin?group=${g.value}`}
                  className="flex flex-col items-center rounded-xl border border-line py-3 hover:border-line-strong hover:bg-paper"
                >
                  <span className="text-sm font-semibold text-blood">{g.label}</span>
                  <span className="font-display text-2xl font-bold">{readyBy.get(g.value) ?? 0}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
