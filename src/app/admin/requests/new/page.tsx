import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminGate, AdminShell } from "@/components/admin-shell";
import { PageHeader } from "@/components/page-header";
import { RequestForm } from "@/components/request-form";

export const metadata: Metadata = { title: "New blood request" };

export default function Page() {
  return (
    <AdminShell>
      <PageHeader title="New blood request" back={{ href: "/admin/requests", label: "Requests" }} />
      <Suspense fallback={null}>
        <AdminGate>
          <div className="card max-w-[40rem] p-6 sm:p-8">
            <RequestForm />
          </div>
        </AdminGate>
      </Suspense>
    </AdminShell>
  );
}
