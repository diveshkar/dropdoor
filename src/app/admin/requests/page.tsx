import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdminShell } from "@/components/admin-shell";
import { PlusIcon } from "@/components/icons";
import { PageHeader } from "@/components/page-header";
import { GroupBadge, Progress, RequestStatusPill, tally, UrgencyPill } from "@/components/request-bits";
import { requireAdmin } from "@/lib/auth";
import { BLOOD_GROUPS } from "@/lib/blood-groups";
import { getDb } from "@/lib/db";
import { formatDateTime } from "@/lib/outreach";

export const metadata: Metadata = { title: "Blood requests" };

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

async function Requests() {
  await requireAdmin();

  const found = await getDb().bloodRequest.findMany({
    orderBy: { createdAt: "desc" },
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
      outreach: { select: { responseStatus: true } },
    },
  });
  // Open requests first, newest first within each group.
  const requests = [...found].sort((a, b) => Number(b.status === "OPEN") - Number(a.status === "OPEN"));
  const openCount = requests.filter((r) => r.status === "OPEN").length;

  if (requests.length === 0) {
    return (
      <div className="card flex flex-col items-start gap-3 px-6 py-10">
        <p className="font-display text-xl font-bold">No requests yet.</p>
        <p className="text-muted">When a hospital needs blood, create a request to find and message donors.</p>
        <Link href="/admin/requests/new" className="button button-small mt-1">
          <PlusIcon size={18} />
          New request
        </Link>
      </div>
    );
  }

  return (
    <section aria-label="Requests" className="card overflow-hidden">
      <div className="border-b border-line bg-paper/60 px-4 py-2.5 text-sm font-semibold sm:px-5">
        {openCount} open, {requests.length} in total
      </div>
      <ul>
        {requests.map((r) => {
          const t = tally(r.outreach);
          const group = BLOOD_GROUPS.find((g) => g.value === r.bloodGroup)?.label ?? "";
          const open = r.status === "OPEN";
          return (
            <li key={r.id} className="border-b border-line last:border-b-0">
              <Link
                href={`/admin/requests/${r.id}`}
                className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-3 px-4 py-4 hover:bg-paper/70 sm:px-5 lg:grid-cols-[auto_minmax(0,1fr)_11rem_5.5rem_5.5rem]"
              >
                <GroupBadge label={group} />
                <div className="flex min-w-0 flex-col gap-0.5">
                  <span className="truncate font-semibold">{r.hospitalOrLocation}</span>
                  <span className="text-[0.9375rem] text-muted">
                    {r.unitsNeeded} {r.unitsNeeded === 1 ? "unit" : "units"},{" "}
                    {r.neededBy ? `needed by ${formatDateTime(r.neededBy)}` : `asked ${formatDateTime(r.createdAt)}`}
                  </span>
                </div>
                <div className="col-span-2 lg:col-span-1">
                  {t.total === 0 ? (
                    <p className="text-sm text-muted">Nobody messaged yet</p>
                  ) : (
                    <Progress done={t.yes} total={r.unitsNeeded} />
                  )}
                </div>
                <div className="col-span-2 flex flex-wrap items-center gap-2 lg:contents">
                  {open ? (
                    <div className="flex">
                      <UrgencyPill urgency={r.urgency} />
                    </div>
                  ) : (
                    <span className="hidden lg:block" />
                  )}
                  <div className="flex">
                    <RequestStatusPill status={r.status} />
                  </div>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
