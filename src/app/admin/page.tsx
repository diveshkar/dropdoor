import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdminShell } from "@/components/admin-shell";
import { DonorFilters } from "@/components/donor-filters";
import { DonorList } from "@/components/donor-list";
import { PlusIcon } from "@/components/icons";
import { PageHeader } from "@/components/page-header";
import { audit } from "@/lib/audit";
import { requireAdmin } from "@/lib/auth";
import { BLOOD_GROUPS } from "@/lib/blood-groups";
import { buildWhere, dashboardHref, PAGE_SIZE, parseFilters, readyWhere } from "@/lib/dashboard";
import { getDb } from "@/lib/db";
import { isEligible, todayInColombo } from "@/lib/eligibility";
import { formatDateShort, formatPhone } from "@/lib/format";

export const metadata: Metadata = { title: "Donors" };

const NOTICES: Record<string, string> = {
  added: "Donor added.",
  saved: "Changes saved.",
  deleted: "Donor deleted.",
};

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
  const params = await searchParams;
  const filters = parseFilters(params);
  const notice = typeof params.notice === "string" ? NOTICES[params.notice] : undefined;
  const today = todayInColombo();
  const db = getDb();

  const [totals, readyCounts, matching, openRequests] = await Promise.all([
    db.donor.groupBy({ by: ["bloodGroup"], _count: { _all: true } }),
    db.donor.groupBy({ by: ["bloodGroup"], where: readyWhere(today), _count: { _all: true } }),
    db.donor.count({ where: buildWhere(filters, today) }),
    db.bloodRequest.findMany({
      where: { status: "OPEN" },
      orderBy: { createdAt: "desc" },
      take: 20,
      select: { id: true, bloodGroup: true, unitsNeeded: true, hospitalOrLocation: true },
    }),
  ]);
  // A page number past the end (after deleting, or an old bookmark) shows the last page, not an empty one.
  filters.page = Math.min(filters.page, Math.max(1, Math.ceil(matching / PAGE_SIZE)));
  const donors = await db.donor.findMany({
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
  });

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
    <div className="flex flex-col gap-6 lg:gap-8">
      {notice && (
        <p role="status" className="rounded-xl bg-[var(--ok-bg)] px-4 py-3 text-[0.9375rem] font-semibold text-[var(--ok-ink)]">
          {notice}
        </p>
      )}
      <section aria-labelledby="ready-heading" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <h2 id="ready-heading" className="font-display text-lg font-bold tracking-tight">
            Ready to donate now
          </h2>
          <p className="text-[0.9375rem] text-muted">
            {readyNow} of {registered} registered. The level shows how much of each group is ready. Tap one to filter.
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
                <span className="ledger-tube" aria-hidden="true">
                  <span style={{ height: `${total ? Math.round((ready / total) * 100) : 0}%` }} />
                </span>
                <span className="flex flex-col">
                  <span className="ledger-group">{g.label}</span>
                  <span className="ledger-ready">{ready}</span>
                  <span className="ledger-sub">of {total}</span>
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      <section aria-label="Donor list" className="card overflow-clip">
        <div className="border-b border-line p-4 sm:p-5">
          <DonorFilters key={dashboardHref({ ...filters, page: 1 })} filters={filters} />
        </div>

        {matching === 0 ? (
          <EmptyState anyDonors={registered > 0} filtered={filtered} />
        ) : (
          <>
            <DonorList
              key={dashboardHref(filters)}
              matching={matching}
              filtered={filtered}
              csvHref={dashboardHref(filters).replace("/admin", "/admin/export")}
              openRequests={openRequests.map((r) => ({
                id: r.id,
                label: `${groupLabel(r.bloodGroup)}, ${r.unitsNeeded} ${r.unitsNeeded === 1 ? "unit" : "units"}, ${r.hospitalOrLocation}`,
              }))}
              rows={donors.map((d) => ({
                id: d.id,
                name: d.fullName,
                phone: d.phone,
                phoneText: formatPhone(d.phone),
                group: groupLabel(d.bloodGroup),
                area: d.area.name,
                readyFrom: isEligible(d.eligibleFrom, today) ? null : formatDateShort(d.eligibleFrom!),
                available: d.isAvailable,
              }))}
            />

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

function groupLabel(value: string): string {
  return BLOOD_GROUPS.find((g) => g.value === value)?.label ?? "";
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
