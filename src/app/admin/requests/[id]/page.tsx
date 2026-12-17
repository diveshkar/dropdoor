import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { setRequestStatus } from "@/app/admin/request-actions";
import { AdminShell } from "@/components/admin-shell";
import { AutoRefresh } from "@/components/auto-refresh";
import { PhoneIcon } from "@/components/icons";
import { PageHeader } from "@/components/page-header";
import { GroupBadge, Progress, RequestStatusPill, tally, UrgencyPill } from "@/components/request-bits";
import { SendButton } from "@/components/send-button";
import { audit } from "@/lib/audit";
import { requireAdmin } from "@/lib/auth";
import { BLOOD_GROUPS } from "@/lib/blood-groups";
import { getDb } from "@/lib/db";
import { todayInColombo } from "@/lib/eligibility";
import { formatPhone } from "@/lib/format";
import { formatDateTime } from "@/lib/outreach";
import {
  CONTACT_COOLDOWN_DAYS,
  contactCutoff,
  matchingDonorsWhere,
  MAX_MATCHES_SHOWN,
  recentlyContactedWhere,
} from "@/lib/requests";

export const metadata: Metadata = { title: "Blood request" };

const ROW = "flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-line px-5 py-3.5 last:border-b-0";

export default function Page(props: PageProps<"/admin/requests/[id]">) {
  return (
    <AdminShell>
      <Suspense fallback={<p className="hint">Loading request…</p>}>
        <Detail params={props.params} />
      </Suspense>
    </AdminShell>
  );
}

async function Detail({ params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  const { id } = await params;
  const db = getDb();

  const request = await db.bloodRequest.findUnique({
    where: { id },
    include: {
      outreach: {
        orderBy: { sentAt: "asc" },
        include: { donor: { select: { id: true, fullName: true, phone: true, area: { select: { name: true } } } } },
      },
    },
  });
  if (!request) notFound();

  const open = request.status === "OPEN";
  const today = todayInColombo();
  const since = contactCutoff();

  const [matches, matchCount, hiddenCount] = open
    ? await Promise.all([
        db.donor.findMany({
          where: matchingDonorsWhere(id, request.bloodGroup, today, since),
          orderBy: [{ lastDonationDate: { sort: "asc", nulls: "first" } }, { createdAt: "asc" }],
          take: MAX_MATCHES_SHOWN,
          select: { id: true, fullName: true, phone: true, area: { select: { name: true } } },
        }),
        db.donor.count({ where: matchingDonorsWhere(id, request.bloodGroup, today, since) }),
        db.donor.count({ where: recentlyContactedWhere(id, request.bloodGroup, today, since) }),
      ])
    : [[], 0, 0];

  await audit(admin.id, "VIEW_REQUEST", { requestId: id, status: request.status });

  const group = BLOOD_GROUPS.find((g) => g.value === request.bloodGroup)?.label ?? "";
  const t = tally(request.outreach);
  const yes = request.outreach.filter((o) => o.responseStatus === "ACCEPTED");
  const waiting = request.outreach.filter((o) => o.responseStatus === "PENDING");
  const no = request.outreach.filter((o) => o.responseStatus === "DECLINED");
  const units = `${request.unitsNeeded} ${request.unitsNeeded === 1 ? "unit" : "units"}`;

  return (
    <>
      {open && <AutoRefresh />}

      <PageHeader
        back={{ href: "/admin/requests", label: "Requests" }}
        title={`${units} at ${request.hospitalOrLocation}`}
        description={
          <span className="flex flex-wrap items-center gap-2">
            {open && <UrgencyPill urgency={request.urgency} />}
            <RequestStatusPill status={request.status} />
          </span>
        }
        actions={
          open ? (
            <>
              <form action={setRequestStatus.bind(null, id, "FULFILLED")}>
                <button type="submit" className="button button-small">
                  Mark as fulfilled
                </button>
              </form>
              <form action={setRequestStatus.bind(null, id, "CANCELLED")}>
                <button type="submit" className="button button-quiet button-small">
                  Cancel request
                </button>
              </form>
            </>
          ) : (
            <form action={setRequestStatus.bind(null, id, "OPEN")}>
              <button type="submit" className="button button-quiet button-small">
                Reopen request
              </button>
            </form>
          )
        }
      />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_19rem] lg:gap-8">
        <aside className="card flex flex-col gap-5 p-5 lg:sticky lg:top-8 lg:col-start-2 lg:row-start-1">
          <div className="flex items-center gap-4">
            <GroupBadge label={group} size="lg" />
            <div className="flex flex-col">
              <span className="font-display text-xl font-bold leading-tight">{units}</span>
              <span className="text-sm text-muted">{group} blood needed</span>
            </div>
          </div>

          {t.total > 0 ? (
            <Progress done={yes.length} total={request.unitsNeeded} />
          ) : (
            <p className="text-sm text-muted">Nobody messaged yet.</p>
          )}

          <dl className="facts border-t border-line pt-1 [&>div]:py-2 lg:[&>div]:py-3">
            <div>
              <dt>Needed by</dt>
              <dd>{request.neededBy ? formatDateTime(request.neededBy) : "No deadline"}</dd>
            </div>
            <div>
              <dt>Asked</dt>
              <dd>{formatDateTime(request.createdAt)}</dd>
            </div>
            {request.contactName && (
              <div>
                <dt>Donors ask for</dt>
                <dd>{request.contactName}</dd>
              </div>
            )}
            {request.contactPhone && (
              <div>
                <dt>Phone</dt>
                <dd>{request.contactPhone}</dd>
              </div>
            )}
          </dl>
        </aside>

        <div className="flex flex-col gap-6 lg:col-start-1 lg:row-start-1">
          {open && yes.length >= request.unitsNeeded && (
            <p className="rounded-xl bg-[var(--ok-bg)] px-4 py-3 text-[0.9375rem] font-semibold text-[var(--ok-ink)]">
              Enough donors said yes. Mark the request as fulfilled when the blood is collected.
            </p>
          )}

          {yes.length > 0 && (
            <ListCard title="Can come" count={yes.length}>
              {yes.map((o) => (
                <li key={o.id} className={ROW}>
                  <div className="flex flex-col">
                    <span className="font-semibold">{o.donor.fullName}</span>
                    <span className="text-[0.9375rem] text-muted">
                      {o.donor.area.name}
                      {o.respondedAt ? `, replied ${formatDateTime(o.respondedAt)}` : ""}
                    </span>
                  </div>
                  <a
                    href={`tel:${o.donor.phone}`}
                    className="inline-flex items-center gap-2 text-[0.9375rem] font-semibold underline decoration-line-strong underline-offset-4 hover:decoration-ink"
                  >
                    <PhoneIcon size={16} />
                    {formatPhone(o.donor.phone)}
                  </a>
                </li>
              ))}
            </ListCard>
          )}

          {waiting.length > 0 && (
            <ListCard title="Waiting for a reply" count={waiting.length}>
              {waiting.map((o) => (
                <li key={o.id} className={ROW}>
                  <div className="flex flex-col">
                    <span className="font-semibold">{o.donor.fullName}</span>
                    <span className="text-[0.9375rem] text-muted">
                      {o.donor.area.name}, messaged {formatDateTime(o.sentAt)}
                    </span>
                  </div>
                  {open && (
                    <SendButton requestId={id} donorId={o.donor.id} name={o.donor.fullName} label="Send again" primary={false} />
                  )}
                </li>
              ))}
            </ListCard>
          )}

          {no.length > 0 && (
            <ListCard title="Can’t come" count={no.length}>
              {no.map((o) => (
                <li key={o.id} className={`${ROW} text-muted`}>
                  <span>{o.donor.fullName}</span>
                  <span className="text-[0.9375rem]">{o.donor.area.name}</span>
                </li>
              ))}
            </ListCard>
          )}

          {open && (
            <ListCard
              title={`${group} donors ready to message`}
              count={matchCount}
              note={
                `Ready to donate and not yet messaged for this request.` +
                (hiddenCount > 0
                  ? ` ${hiddenCount} more ${hiddenCount === 1 ? "donor is" : "donors are"} hidden because they were messaged in the last ${CONTACT_COOLDOWN_DAYS} days.`
                  : "")
              }
            >
              {matches.length === 0 ? (
                <li className="px-5 py-6 text-muted">No donors to message right now.</li>
              ) : (
                matches.map((d) => (
                  <li key={d.id} className={ROW}>
                    <div className="flex flex-col">
                      <span className="font-semibold">{d.fullName}</span>
                      <span className="text-[0.9375rem] text-muted">
                        {d.area.name}, {formatPhone(d.phone)}
                      </span>
                    </div>
                    <SendButton requestId={id} donorId={d.id} name={d.fullName} />
                  </li>
                ))
              )}
              {matchCount > matches.length && (
                <li className="bg-paper/60 px-5 py-3 text-sm text-muted">
                  Showing the first {matches.length}. Message some, and the next donors will appear.
                </li>
              )}
            </ListCard>
          )}
        </div>
      </div>
    </>
  );
}

function ListCard({
  title,
  count,
  note,
  children,
}: {
  title: string;
  count: number;
  note?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="card overflow-hidden" aria-label={title}>
      <header className="flex flex-col gap-0.5 border-b border-line bg-paper/60 px-5 py-3.5">
        <h2 className="font-display flex items-center gap-2.5 text-[1.0625rem] font-bold tracking-tight">
          {title}
          <span className="rounded-full bg-line px-2 py-0.5 font-sans text-xs font-semibold text-muted">{count}</span>
        </h2>
        {note && <p className="text-sm text-muted">{note}</p>}
      </header>
      <ul>{children}</ul>
    </section>
  );
}
