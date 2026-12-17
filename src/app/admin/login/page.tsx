import type { Metadata } from "next";
import { LoginForm } from "@/components/login-form";
import { PageShell } from "@/components/page-shell";

export const metadata: Metadata = { title: "Admin sign in", robots: { index: false, follow: false } };

export default function Page() {
  return (
    <PageShell>
      <div className="flex flex-col gap-2">
        <h1 className="card-title">Admin sign in</h1>
        <p className="text-muted">Only the approved admin can sign in.</p>
      </div>
      <LoginForm />
    </PageShell>
  );
}
