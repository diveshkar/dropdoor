import type { Metadata } from "next";
import Link from "next/link";
import { PageShell } from "@/components/page-shell";

export const metadata: Metadata = { title: "Removed", robots: { index: false } };

export default function Page() {
  return (
    <PageShell>
      <div className="flex flex-col gap-2">
        <h1 className="card-title">You&rsquo;re removed.</h1>
        <p className="text-muted">
          Your details are deleted. Thank you for being willing to help. You can register again whenever you like.
        </p>
      </div>
      <Link href="/" className="button button-quiet">
        Register again
      </Link>
    </PageShell>
  );
}
