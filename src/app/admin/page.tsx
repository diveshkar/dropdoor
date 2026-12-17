import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { setAvailability } from "@/app/admin/actions";
import { AdminShell } from "@/components/admin-shell";
import { DonorFilters } from "@/components/donor-filters";
import { DownloadIcon, PlusIcon } from "@/components/icons";
import { PageHeader } from "@/components/page-header";
import { RecordDonationButton } from "@/components/record-donation-button";
import { audit } from "@/lib/audit";
import { requireAdmin } from "@/lib/auth";
import { BLOOD_GROUPS } from "@/lib/blood-groups";
import { buildWhere, dashboardHref, PAGE_SIZE, parseFilters, readyWhere } from "@/lib/dashboard";
import { getDb } from "@/lib/db";
import { isEligible, todayInColombo } from "@/lib/eligibility";
import { formatDateShort, formatPhone } from "@/lib/format";

export const metadata: Metadata = { title: "Donors" };

/** Desktop table columns: name and phone, group, area, status, actions. Shared by the header and every row. */
const COLUMNS = "xl:grid xl:grid-cols-[minmax(0,2fr)_3.5rem_minmax(0,1.4fr)_10rem_19.5rem] xl:items-center xl:gap-4";

export default function Page({ searchParams }: PageProps<"/admin">) {
  return (
    <AdminShell>
      <PageHeader
        title="Donors"
        actions={
          <Link href="/admin/donors/new" className="button button-small">
            <PlusIcon size={18} />
            Add donor
          </Link>
        }
      />
      <Suspense fallback={<p className="hint">Loading donors…</p>}>
        <Dashboard searchParams={searchParams} />
      </Suspense>
    </AdminShell>
  );
}

async function Dashboard({ searchParams }: { searchParams: PageProps<"/admin">["searchParams"] }) {
  const admin = await requireAdmin();
  const filters = parseFilters(await searchParams);
  const today = todayInColombo();
  const db = getDb();

  const [totals, readyCounts, matching, donors] = await Promise.all([
    db.donor.groupBy({ by: ["bloodGroup"], _count: { _all: true } }),
    db.donor.groupBy({ by: ["bloodGroup"], where: readyWhere(today), _count: { _all: true } }),
    db.donor.count({ where: buildWhere(filters, today) }),
    db.donor.findMany({
      where: buildWhere(filters, today),
      orderBy: [{ fullName: "asc" }, { id: "asc" }],
      skip: (filters.page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        id: true,
        fullName: true,
        phone: true,
        bloodGroup: true,
        eligibleFrom: true,
        isAvailable: true,
        area: { select: { name: true } },
      },
    }),
  ]);

  await audit(admin.id, "VIEW_DONOR_LIST", {
    group: filters.group ?? null,
    area: filters.area ?? null,
    status: filters.status ?? null,
    searched: Boolean(filters.q),
    page: filters.page,
  });

  const totalBy = new Map(totals.map((t) => [t.bloodGroup, t._count._all]));
  const readyBy = new Map(readyCounts.map((t) => [t.bloodGroup, t._count._all]));
  const registered = totals.reduce((n, t) => n + t._count._all, 0);
  const readyNow = readyCounts.reduce((n, t) => n + t._count._all, 0);
  const filtered = Boolean(filters.group || filters.area || filters.status || filters.q);

  const first = (filters.page - 1) * PAGE_SIZE + 1;
  const last = Math.min(filters.page * PAGE_SIZE, matching);

  return (
    <div className="flex flex-col gap-9">
      <section aria-labelledby="ready-heading" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <h2 id="ready-heading" className="font-display text-lg font-bold tracking-tight">
            Ready to donate now
          </h2>
          <p className="text-[0.9375rem] text-muted">
            {readyNow} of {registered} registered. Tap a blood group to filter the list.
          </p>
        </div>
        <div className="ledger">
          {BLOOD_GROUPS.map((g) => {
            const selected = filters.group === g.value;
            const ready = readyBy.get(g.value) ?? 0;
            const total = totalBy.get(g.value) ?? 0;
            return (
              <Link
                key={g.value}
                href={dashboardHref({ ...filters, group: selected ? undefined : g.value, page: 1 })}
                className="ledger-cell"
                aria-current={selected ? "true" : undefined}
                aria-label={`${g.label}: ${ready} ready of ${total}`}
              >
                <span className="ledger-group">{g.label}</span>
                <span className="ledger-ready">{ready}</span>
                <span className="ledger-sub">of {total}</span>
              </Link>
            );
          })}
        </div>
      </section>

      <section aria-label="Donor list" className="card overflow-hidden">
        <div className="border-b border-line p-4 sm:p-5">
          <DonorFilters filters={filters} />
        </div>

        {matching === 0 ? (
          <EmptyState anyDonors={registered > 0} filtered={filtered} />
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-line bg-paper/60 px-4 py-2.5 sm:px-5">
              <p className="text-sm font-semibold">
                {matching} {matching === 1 ? "donor" : "donors"}
                {filtered && (
                  <Link href="/admin" className="ml-3 font-semibold text-muted underline underline-offset-4 hover:text-ink">
                    Clear filters
                  </Link>
                )}
              </p>
              <a
                href={dashboardHref(filters).replace("/admin", "/admin/export")}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink underline decoration-line-strong underline-offset-4 hover:decoration-ink"
              >
                <DownloadIcon size={16} />
                Download CSV
              </a>
            </div>

            <ul>
              <li
                aria-hidden="true"
                className={`hidden border-b border-line px-5 py-2.5 text-[0.8125rem] font-semibold text-muted ${COLUMNS}`}
              >
                <span>Name</span>
                <span>Group</span>
                <span>Area</span>
                <span>Status</span>
                <span>Actions</span>
              </li>
              {donors.map((d) => {
                const eligible = isEligible(d.eligibleFrom, today);
                const group = BLOOD_GROUPS.find((g) => g.value === d.bloodGroup)?.label ?? "";
                return (
                  <li
                    key={d.id}
                    className={`flex flex-col gap-2.5 border-b border-line px-4 py-4 last:border-b-0 sm:px-5 md:grid md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_auto] md:items-center md:gap-5 ${COLUMNS}`}
                  >
                    <div className="flex items-start justify-between gap-3 xl:block">
                      <div className="min-w-0">
                        <p className="truncate font-semibold">{d.fullName}</p>
                        <a href={`tel:${d.phone}`} className="text-[0.9375rem] text-muted underline-offset-4 hover:underline">
                          {formatPhone(d.phone)}
                        </a>
                      </div>
                      <span className="font-display text-xl font-bold text-blood xl:hidden">{group}</span>
                    </div>
                    <span className="font-display hidden text-xl font-bold text-blood xl:block">{group}</span>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 md:flex-col md:items-start xl:contents">
                      <span className="text-[0.9375rem] text-muted">{d.area.name}</span>
                      <StatusPill eligible={eligible} eligibleFrom={d.eligibleFrom} available={d.isAvailable} />
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 md:grid md:grid-cols-[9.75rem_auto] md:gap-x-3 xl:grid-cols-[9.75rem_minmax(0,1fr)]">
                      {eligible ? <RecordDonationButton donorId={d.id} name={d.fullName} /> : <span className="hidden md:block" />}
                      <form action={setAvailability.bind(null, d.id, !d.isAvailable)}>
                        <button type="submit" className="link-button whitespace-nowrap">
                          {d.isAvailable ? "Mark unavailable" : "Mark available"}
                        </button>
                      </form>
                    </div>
                  </li>
                );
              })}
            </ul>

            {matching > PAGE_SIZE && (
              <nav
                aria-label="Pages"
                className="flex items-center justify-between gap-4 border-t border-line bg-paper/60 px-4 py-3 sm:px-5"
              >
                <p className="text-sm text-muted">
                  Showing {first} to {last} of {matching}
                </p>
                <div className="flex gap-2">
                  {filters.page > 1 && (
                    <Link href={dashboardHref({ ...filters, page: filters.page - 1 })} className="button button-quiet button-small">
                      Previous
                    </Link>
                  )}
                  {last < matching && (
                    <Link href={dashboardHref({ ...filters, page: filters.page + 1 })} className="button button-quiet button-small">
                      Next
                    </Link>
                  )}
                </div>
              </nav>
            )}
          </>
        )}
      </section>
    </div>
  );
}

function StatusPill({
  eligible,
  eligibleFrom,
  available,
}: {
  eligible: boolean;
  eligibleFrom: Date | null;
  available: boolean;
}) {
  if (!eligible && eligibleFrom) {
    return <span className="pill pill-wait">Ready from {formatDateShort(eligibleFrom)}</span>;
  }
  if (!available) return <span className="pill pill-off">Unavailable</span>;
  return <span className="pill pill-ok">Ready now</span>;
}

function EmptyState({ anyDonors, filtered }: { anyDonors: boolean; filtered: boolean }) {
  if (!anyDonors) {
    return (
      <div className="flex flex-col items-start gap-3 px-6 py-10">
        <p className="font-display text-xl font-bold">No donors yet.</p>
        <p className="text-muted">Share the registration page, or add a donor yourself.</p>
        <Link href="/admin/donors/new" className="button button-small mt-1">
          <PlusIcon size={18} />
          Add donor
        </Link>
      </div>
    );
  }
  return (
    <div className="flex flex-col items-start gap-3 px-6 py-10">
      <p className="font-display text-xl font-bold">No donors match.</p>
      <p className="text-muted">Try a different name, area or status.</p>
      {filtered && (
        <Link href="/admin" className="button button-quiet button-small mt-1">
          Clear filters
        </Link>
      )}
    </div>
  );
}
