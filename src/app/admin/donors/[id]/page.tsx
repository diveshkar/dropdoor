import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { updateDonor } from "@/app/admin/actions";
import { AdminShell } from "@/components/admin-shell";
import { DeleteDonorButton } from "@/components/delete-donor-button";
import { PageHeader } from "@/components/page-header";
import { RegisterForm } from "@/components/register-form";
import { ResponsePill } from "@/components/request-bits";
import { audit } from "@/lib/audit";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Edit donor" };

export default function Page(props: PageProps<"/admin/donors/[id]">) {
  return (
    <AdminShell>
      <Suspense fallback={<p className="hint">Loading donor…</p>}>
        <Edit params={props.params} />
      </Suspense>
    </AdminShell>
  );
}

async function Edit({ params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  const { id } = await params;

  const donor = await getDb().donor.findUnique({
    where: { id },
    select: {
      fullName: true,
      phone: true,
      bloodGroup: true,
      dateOfBirth: true,
      lastDonationDate: true,
      createdAt: true,
      area: { select: { name: true } },
      donations: { orderBy: { donatedOn: "desc" }, take: 5, select: { id: true, donatedOn: true } },
      outreach: {
        orderBy: { sentAt: "desc" },
        take: 5,
        select: { id: true, responseStatus: true, request: { select: { hospitalOrLocation: true } } },
      },
    },
  });
  if (!donor) notFound();
  await audit(admin.id, "VIEW_DONOR", { donorId: id });

  const day = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : "");

  return (
    <>
      <PageHeader
        title={donor.fullName}
        back={{ href: "/admin", label: "Donors" }}
        description={`On the list since ${formatDate(donor.createdAt)}`}
        actions={<DeleteDonorButton donorId={id} name={donor.fullName} />}
      />
      <RegisterForm
        action={updateDonor.bind(null, id)}
        submitLabel="Save changes"
        pendingLabel="Saving…"
        initialValues={{
          fullName: donor.fullName,
          phone: donor.phone.replace(/^\+94/, "0"),
          bloodGroup: donor.bloodGroup,
          area: donor.area.name,
          dateOfBirth: day(donor.dateOfBirth),
          lastDonationDate: day(donor.lastDonationDate),
        }}
        note={
          <p className="rounded-xl bg-harbour-soft p-4 text-[0.875rem]">
            Recorded a donation by mistake? Correct or clear <strong>the last time they gave blood</strong> and save. The 4
            month wait is worked out again.
          </p>
        }
        history={
          <div className="flex flex-col gap-3 text-[0.9375rem] text-muted">
            <div>
              <h2 className="font-semibold text-ink">Donations</h2>
              {donor.donations.length === 0 ? (
                <p>None recorded here yet.</p>
              ) : (
                <p>{donor.donations.map((d) => formatDate(d.donatedOn)).join(", ")}</p>
              )}
            </div>
            <div>
              <h2 className="font-semibold text-ink">Requests they were messaged for</h2>
              {donor.outreach.length === 0 ? (
                <p>None yet.</p>
              ) : (
                <ul className="mt-1 flex flex-col gap-2">
                  {donor.outreach.map((o) => (
                    <li key={o.id} className="flex flex-wrap items-center justify-between gap-2">
                      <span>{o.request.hospitalOrLocation}</span>
                      <ResponsePill status={o.responseStatus} />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        }
      />
    </>
  );
}
