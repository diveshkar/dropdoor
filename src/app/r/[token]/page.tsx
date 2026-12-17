import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { respond } from "@/app/r/actions";
import { PhoneIcon } from "@/components/icons";
import { PageShell } from "@/components/page-shell";
import { UrgencyPill } from "@/components/request-bits";
import { BLOOD_GROUPS } from "@/lib/blood-groups";
import { getDb } from "@/lib/db";
import { formatPhone } from "@/lib/format";
import { formatDateTime } from "@/lib/outreach";

export const metadata: Metadata = { title: "Blood request", robots: { index: false, follow: false } };

export default function Page(props: PageProps<"/r/[token]">) {
  return (
    <PageShell>
      <Suspense fallback={<p className="hint">Loading&hellip;</p>}>
        <Reply params={props.params} />
      </Suspense>
    </PageShell>
  );
}

async function Reply({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (token.length < 20) notFound();

  const log = await getDb().outreachLog.findUnique({
    where: { responseToken: token },
    select: {
      responseStatus: true,
      donor: { select: { fullName: true } },
      request: {
        select: {
          bloodGroup: true,
          unitsNeeded: true,
          hospitalOrLocation: true,
          urgency: true,
          status: true,
          neededBy: true,
          contactName: true,
          contactPhone: true,
        },
      },
    },
  });
  if (!log) notFound();

  const r = log.request;
  const group = BLOOD_GROUPS.find((g) => g.value === r.bloodGroup)?.label ?? "";
  const firstName = log.donor.fullName.split(" ")[0];
  const open = r.status === "OPEN";
  const answered = log.responseStatus !== "PENDING";

  if (!open) {
    return (
      <div className="flex flex-col gap-2">
        <h1 className="card-title">This request is closed.</h1>
        <p className="text-muted">
          Thank you for being willing to help. The blood is no longer needed for this request.
        </p>
      </div>
    );
  }

  return (
    <>
      <h1 className="card-title">{firstName}, can you donate?</h1>

      <div className="flex items-center gap-4 rounded-xl border border-line p-4">
        <div className="grid h-[4.5rem] w-[4.5rem] shrink-0 place-items-center rounded-xl bg-blood-soft font-display text-[1.875rem] font-bold tracking-tight text-blood">
          {group}
        </div>
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold">
              {r.unitsNeeded} {r.unitsNeeded === 1 ? "unit" : "units"} needed
            </span>
            <UrgencyPill urgency={r.urgency} />
          </div>
          <span className="font-semibold leading-snug">{r.hospitalOrLocation}</span>
          {r.neededBy && <span className="text-sm text-muted">Needed by {formatDateTime(r.neededBy)}</span>}
        </div>
      </div>

      {!answered && (
        <div className="flex flex-col gap-3">
          <form action={respond.bind(null, token, "ACCEPTED")}>
            <button type="submit" className="button">
              Yes, I can come
            </button>
          </form>
          <form action={respond.bind(null, token, "DECLINED")}>
            <button type="submit" className="button button-quiet">
              No, I can&rsquo;t this time
            </button>
          </form>
        </div>
      )}

      {log.responseStatus === "ACCEPTED" && (
        <div className="flex flex-col gap-4">
          <div className="rounded-xl bg-[var(--ok-bg)] p-4 text-[var(--ok-ink)]">
            <p className="font-semibold">Thank you. Please go to {r.hospitalOrLocation}.</p>
            {(r.contactName || r.contactPhone) && (
              <p className="mt-1 text-[0.9375rem]">Ask for {r.contactName ?? "the blood bank"}.</p>
            )}
          </div>
          {r.contactPhone && (
            <a href={`tel:${r.contactPhone.replace(/[^\d+]/g, "")}`} className="button button-quiet">
              <PhoneIcon size={20} />
              Call {r.contactPhone.startsWith("+94") ? formatPhone(r.contactPhone) : r.contactPhone}
            </a>
          )}
          <form action={respond.bind(null, token, "DECLINED")}>
            <button type="submit" className="link-button">
              I can&rsquo;t come after all
            </button>
          </form>
        </div>
      )}

      {log.responseStatus === "DECLINED" && (
        <div className="flex flex-col gap-3">
          <p>Thanks for letting us know. We won&rsquo;t ask again for this request.</p>
          <form action={respond.bind(null, token, "ACCEPTED")}>
            <button type="submit" className="link-button">
              I can come after all
            </button>
          </form>
        </div>
      )}
    </>
  );
}
