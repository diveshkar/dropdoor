import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CheckIcon } from "@/components/icons";
import { PageShell } from "@/components/page-shell";
import { RemoveButton } from "@/components/remove-button";
import { BLOOD_GROUPS } from "@/lib/blood-groups";
import { getDb } from "@/lib/db";
import { isEligible } from "@/lib/eligibility";
import { formatDate, formatPhone } from "@/lib/format";

// This page is reached by a private link. Keep it out of search results.
export const metadata: Metadata = {
  title: "Your registration",
  robots: { index: false, follow: false },
};

export default function Page({ params }: PageProps<"/me/[token]">) {
  return (
    <PageShell>
      <Suspense fallback={<p className="hint">Loading your registration&hellip;</p>}>
        <Registration params={params} />
      </Suspense>
    </PageShell>
  );
}

async function Registration({ params }: { params: PageProps<"/me/[token]">["params"] }) {
  const { token } = await params;

  const donor =
    token.length >= 20
      ? await getDb().donor.findUnique({
          where: { manageToken: token },
          select: {
            fullName: true,
            phone: true,
            bloodGroup: true,
            eligibleFrom: true,
            area: { select: { name: true } },
          },
        })
      : null;

  if (!donor) {
    return (
      <>
        <div className="flex flex-col gap-2">
          <h1 className="card-title">This link isn&rsquo;t active.</h1>
          <p className="text-muted">Your registration may have been removed. You&rsquo;re welcome to register again.</p>
        </div>
        <Link href="/" className="button">
          Register as a donor
        </Link>
      </>
    );
  }

  const firstName = donor.fullName.split(" ")[0];
  const group = BLOOD_GROUPS.find((g) => g.value === donor.bloodGroup)?.label ?? "";
  const eligible = isEligible(donor.eligibleFrom);

  return (
    <>
      <div className="flex flex-col gap-2">
        <h1 className="card-title">Thank you, {firstName}.</h1>
        <p className="text-muted">You&rsquo;re on the donor list.</p>
      </div>

      <dl className="facts rounded-xl border border-line px-5 py-1">
        <div>
          <dt>Blood group</dt>
          <dd className="font-display text-[1.375rem] font-bold text-blood">{group}</dd>
        </div>
        <div>
          <dt>Area</dt>
          <dd>{donor.area.name}</dd>
        </div>
        <div>
          <dt>Mobile</dt>
          <dd>{formatPhone(donor.phone)}</dd>
        </div>
      </dl>

      {eligible ? (
        <div className="flex gap-3 rounded-xl bg-[var(--ok-bg)] p-4 text-[var(--ok-ink)]">
          <CheckIcon size={22} className="mt-0.5" />
          <div>
            <p className="font-semibold">You can donate now.</p>
            <p className="mt-0.5 text-[0.9375rem]">
              If your blood group is needed, a coordinator will message you on {formatPhone(donor.phone)}.
            </p>
          </div>
        </div>
      ) : (
        <div className="rounded-xl bg-[var(--wait-bg)] p-4 text-[var(--wait-ink)]">
          <p className="font-semibold">You can donate again from {formatDate(donor.eligibleFrom!)}.</p>
          <p className="mt-0.5 text-[0.9375rem]">We won&rsquo;t contact you before then.</p>
        </div>
      )}

      <div className="flex flex-col gap-4 border-t border-line pt-6">
        <p className="text-[0.9375rem] text-muted">
          This page is private to you. Save the link if you ever want to remove your details.
        </p>
        <RemoveButton token={token} />
      </div>
    </>
  );
}
