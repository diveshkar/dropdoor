import type { Metadata } from "next";
import { Suspense } from "react";
import { addDonor } from "@/app/admin/actions";
import { AdminGate, AdminShell } from "@/components/admin-shell";
import { PageHeader } from "@/components/page-header";
import { RegisterForm } from "@/components/register-form";

export const metadata: Metadata = { title: "Add a donor" };

export default function Page() {
  return (
    <AdminShell>
      <PageHeader title="Add a donor" back={{ href: "/admin", label: "Donors" }} />
      <Suspense fallback={null}>
        <AdminGate>
          <div className="card max-w-[40rem] p-6 sm:p-8">
            <RegisterForm
              action={addDonor}
              voice="they"
              submitLabel="Add donor"
              pendingLabel="Adding…"
              healthText={<>They told me they&rsquo;re in good health and weigh at least 50&nbsp;kg.</>}
              consentText={
                <>
                  They agreed to be contacted when their blood group is needed, and know they can ask to be removed.
                </>
              }
            />
          </div>
        </AdminGate>
      </Suspense>
    </AdminShell>
  );
}
