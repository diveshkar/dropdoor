import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdminGate, AdminShell } from "@/components/admin-shell";
import { PageHeader } from "@/components/page-header";
import { RequestForm } from "@/components/request-form";
import { BLOOD_GROUPS } from "@/lib/blood-groups";
import { getDb } from "@/lib/db";
import { readyWhere } from "@/lib/dashboard";
import { todayInColombo } from "@/lib/eligibility";

export const metadata: Metadata = { title: "New blood request" };

export default function Page() {
  return (
    <AdminShell>
      <PageHeader title="New blood request" back={{ href: "/admin/requests", label: "Requests" }} />
      <Suspense fallback={null}>
        <AdminGate>
          <div className="flex flex-col gap-6">
            <Form />
            <AlreadyOpen />
          </div>
        </AdminGate>
      </Suspense>
    </AdminShell>
  );
}

/** How many donors are ready in each group, so the admin knows what to expect before creating the request. */
async function Form() {
  const counts = await getDb().donor.groupBy({
    by: ["bloodGroup"],
    where: readyWhere(todayInColombo()),
    _count: { _all: true },
  });
  return <RequestForm ready={Object.fromEntries(counts.map((c) => [c.bloodGroup, c._count._all]))} />;
}

/** What is already being asked for, so the same need isn't raised twice. */
async function AlreadyOpen() {
  const open = await getDb().bloodRequest.findMany({
    where: { status: "OPEN" },
    orderBy: { createdAt: "desc" },
    take: 8,
    select: {
      id: true,
      bloodGroup: true,
      unitsNeeded: true,
      hospitalOrLocation: true,
      outreach: { where: { responseStatus: "ACCEPTED" }, select: { id: true } },
    },
  });
  if (open.length === 0) return null;

  return (
    <section aria-labelledby="open-heading" className="flex flex-col gap-3">
      <h2 id="open-heading" className="font-display text-lg font-bold tracking-tight">
        Already open
      </h2>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
        {open.map((r) => (
          <li key={r.id}>
            <Link href={`/admin/requests/${r.id}`} className="card flex items-center gap-3 p-3.5 hover:border-line-strong">
              <span className="w-10 font-display text-lg font-bold text-blood">
                {BLOOD_GROUPS.find((g) => g.value === r.bloodGroup)?.label}
              </span>
              <span className="flex min-w-0 flex-col">
                <span className="truncate font-semibold">{r.hospitalOrLocation}</span>
                <span className="text-sm text-muted">
                  {r.outreach.length} of {r.unitsNeeded} confirmed
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
