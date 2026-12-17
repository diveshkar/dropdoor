import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { addDonor } from "@/app/admin/actions";
import { AdminGate, AdminShell } from "@/components/admin-shell";
import { PageHeader } from "@/components/page-header";
import { RegisterForm } from "@/components/register-form";
import { BLOOD_GROUPS } from "@/lib/blood-groups";
import { getDb } from "@/lib/db";
import { COOLDOWN_MONTHS } from "@/lib/eligibility";
import { formatDateShort } from "@/lib/format";
import { MAX_AGE, MIN_AGE } from "@/lib/validation";

export const metadata: Metadata = { title: "Add a donor" };

export default function Page() {
  return (
    <AdminShell>
      <PageHeader title="Add a donor" back={{ href: "/admin", label: "Donors" }} />
      <Suspense fallback={null}>
        <AdminGate>
          <div className="flex flex-col gap-6">
            <RegisterForm
              action={addDonor}
              submitLabel="Add donor"
              pendingLabel="Adding…"
              healthText={<>They told me they&rsquo;re in good health and weigh at least 50&nbsp;kg.</>}
              consentText={
                <>They agreed to be contacted when their blood group is needed, and know they can ask to be removed.</>
              }
              note={
                <div className="rounded-xl bg-harbour-soft p-4 text-[0.875rem]">
                  <p className="font-semibold">Check before you add</p>
                  <ul className="mt-1.5 flex list-disc flex-col gap-1 pl-5 text-muted">
                    <li>
                      {MIN_AGE} to {MAX_AGE} years old, at least 50&nbsp;kg, and well today.
                    </li>
                    <li>Gave blood recently? Enter the date; they wait {COOLDOWN_MONTHS} months.</li>
                  </ul>
                </div>
              }
            />
            <RecentlyAdded />
          </div>
        </AdminGate>
      </Suspense>
    </AdminShell>
  );
}

/** The last few on the list, so the same person isn't typed in twice. */
async function RecentlyAdded() {
  const donors = await getDb().donor.findMany({
    orderBy: { createdAt: "desc" },
    take: 6,
    select: { id: true, fullName: true, bloodGroup: true, createdAt: true, area: { select: { name: true } } },
  });
  if (donors.length === 0) return null;

  return (
    <section aria-labelledby="recent-heading" className="flex flex-col gap-3">
      <h2 id="recent-heading" className="font-display text-lg font-bold tracking-tight">
        Added recently
      </h2>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
        {donors.map((d) => (
          <li key={d.id}>
            <Link href={`/admin/donors/${d.id}`} className="card flex items-center gap-3 p-3.5 hover:border-line-strong">
              <span className="w-10 font-display text-lg font-bold text-blood">
                {BLOOD_GROUPS.find((g) => g.value === d.bloodGroup)?.label}
              </span>
              <span className="flex min-w-0 flex-col">
                <span className="truncate font-semibold">{d.fullName}</span>
                <span className="truncate text-sm text-muted">
                  {d.area.name}, {formatDateShort(d.createdAt)}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
