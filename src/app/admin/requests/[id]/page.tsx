import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { setRequestStatus } from "@/app/admin/request-actions";
import { AdminShell } from "@/components/admin-shell";
import { AutoRefresh } from "@/components/auto-refresh";
import { BulkSend } from "@/components/bulk-send";
import { PhoneIcon } from "@/components/icons";
import { PageHeader } from "@/components/page-header";
import { RecordDonationButton } from "@/components/record-donation-button";
import { GroupBadge, Progress, RequestStatusPill, tally, UrgencyPill } from "@/components/request-bits";
import { SendButton } from "@/components/send-button";
import { audit } from "@/lib/audit";
import { requireAdmin } from "@/lib/auth";
import { BLOOD_GROUPS } from "@/lib/blood-groups";
import { getDb } from "@/lib/db";
import { isEligible, todayInColombo } from "@/lib/eligibility";
import { formatDateShort, formatPhone } from "@/lib/format";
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
        <Detail params={props.params} searchParams={props.searchParams} />
      </Suspense>
    </AdminShell>
  );
}

async function Detail({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: PageProps<"/admin/requests/[id]">["searchParams"];
}) {
  const admin = await requireAdmin();
  const { id } = await params;
  // Donors ticked on the donor list, to be lined up here.
  const { pick } = await searchParams;
  const picked = typeof pick === "string" ? pick.split(",").filter(Boolean).slice(0, MAX_MATCHES_SHOWN) : [];
  const db = getDb();

  const request = await db.bloodRequest.findUnique({
    where: { id },
    include: {
      outreach: {
        orderBy: { sentAt: "asc" },
        include: {
          donor: {
            select: {
              id: true,
              fullName: true,
              phone: true,
              eligibleFrom: true,
              lastDonationDate: true,
              area: { select: { name: true } },
            },
          },
        },
      },
    },
  });
  if (!request) notFound();

  const open = request.status === "OPEN";
  const today = todayInColombo();
  const since = contactCutoff();

  const matching = matchingDonorsWhere(id, request.bloodGroup, today, since);
  const donorFields = { id: true, fullName: true, phone: true, area: { select: { name: true } } } as const;
  const [pickedMatches, others, matchCount, hiddenCount] = open
    ? await Promise.all([
        db.donor.findMany({ where: { AND: [matching, { id: { in: picked } }] }, select: donorFields }),
        db.donor.findMany({
          where: { AND: [matching, { id: { notIn: picked } }] },
          orderBy: [{ lastDonationDate: { sort: "asc", nulls: "first" } }, { createdAt: "asc" }],
          take: MAX_MATCHES_SHOWN,
          select: donorFields,
        }),
        db.donor.count({ where: matching }),
        db.donor.count({ where: recentlyContactedWhere(id, request.bloodGroup, today, since) }),
      ])
    : [[], [], 0, 0];
  const matches = [...pickedMatches, ...others].slice(0, MAX_MATCHES_SHOWN);
  // Ticked donors who are neither listed below nor already messaged for this request.
  const handled = new Set([...pickedMatches.map((d) => d.id), ...request.outreach.map((o) => o.donor.id)]);
  const skipped = open ? picked.filter((donorId) => !handled.has(donorId)).length : 0;

  await audit(admin.id, "VIEW_REQUEST", { requestId: id, status: request.status });

  const group = BLOOD_GROUPS.find((g) => g.value === request.bloodGroup)?.label ?? "";
  const t = tally(request.outreach);
  const yes = request.outreach.filter((o) => o.responseStatus === "ACCEPTED");
  const waiting = request.outreach.filter((o) => o.responseStatus === "PENDING");
  const no = request.outreach.filter((o) => o.responseStatus === "DECLINED");
  const units = `${request.unitsNeeded} ${request.unitsNeeded === 1 ? "unit" : "units"}`;
  const overdue = open && request.neededBy !== null && request.neededBy < new Date();
  const askedOn = todayInColombo(request.createdAt);

  return (
    <>
      {open && <AutoRefresh />}

      <PageHeader
        back={{ href: "/admin/requests", label: "Requests" }}
        title={`${units} at ${request.hospitalOrLocation}`}
        description={
          <span className="flex flex-wrap items-center gap-2">
            {open && <UrgencyPill urgency={request.urgency} />}
            {overdue && <span className="pill pill-critical">Time passed</span>}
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

      <div className="flex flex-col gap-5">
        <div className="card flex flex-col gap-5 p-5 lg:flex-row lg:items-center lg:gap-10 lg:px-7">
          <div className="flex items-center gap-4">
            <GroupBadge label={group} size="lg" />
            <div className="flex flex-col">
              <span className="font-display text-xl font-bold leading-tight">{units}</span>
              <span className="text-sm text-muted">{group} blood needed</span>
            </div>
          </div>
          <div className="lg:w-[22rem]">
            {t.total > 0 ? (
              <Progress done={yes.length} total={request.unitsNeeded} />
            ) : (
              <p className="text-sm text-muted">Nobody messaged yet.</p>
            )}
          </div>
          <dl className="flex flex-wrap gap-x-10 gap-y-3 border-t border-line pt-4 lg:ml-auto lg:border-t-0 lg:pt-0 [&_dd]:font-semibold [&_dt]:text-sm [&_dt]:text-muted">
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
        </div>

        {overdue && (
          <p className="rounded-xl bg-[var(--wait-bg)] px-4 py-3 text-[0.9375rem] font-semibold text-[var(--wait-ink)]">
            The needed-by time has passed. Mark this request as fulfilled or cancel it, so donors aren’t asked to come.
          </p>
        )}

        {skipped > 0 && (
          <p role="status" className="rounded-xl bg-[var(--wait-bg)] px-4 py-3 text-[0.9375rem] text-[var(--wait-ink)]">
            {skipped} of the donors you selected can’t be messaged for this request: different blood group, not ready, or
            messaged recently.
          </p>
        )}

        {open && yes.length >= request.unitsNeeded && (
          <p className="rounded-xl bg-[var(--ok-bg)] px-4 py-3 text-[0.9375rem] font-semibold text-[var(--ok-ink)]">
            Enough donors said yes. Mark the request as fulfilled when the blood is collected.
          </p>
        )}

        <div className={`grid items-start gap-5 ${open ? "lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]" : "lg:grid-cols-3"}`}>
          {/* Replies come first on a phone: they are what changes. On a wide screen they sit on the right. */}
          <div className={open ? "flex flex-col gap-5 lg:order-2" : "contents"}>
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
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                      <a
                        href={`tel:${o.donor.phone}`}
                        className="inline-flex items-center gap-2 text-[0.9375rem] font-semibold underline decoration-line-strong underline-offset-4 hover:decoration-ink"
                      >
                        <PhoneIcon size={16} />
                        {formatPhone(o.donor.phone)}
                      </a>
                      {o.donor.lastDonationDate && o.donor.lastDonationDate >= askedOn ? (
                        <span className="pill pill-ok">Donation recorded</span>
                      ) : isEligible(o.donor.eligibleFrom, today) ? (
                        <RecordDonationButton donorId={o.donor.id} name={o.donor.fullName} />
                      ) : (
                        <span className="pill pill-wait">Ready from {formatDateShort(o.donor.eligibleFrom!)}</span>
                      )}
                    </div>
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

            {open && request.outreach.length === 0 && (
              <div className="card flex flex-col gap-1 p-5">
                <h2 className="font-display text-[1.0625rem] font-bold tracking-tight">Replies show here</h2>
                <p className="text-[0.9375rem] text-muted">
                  Message a donor from the list. When they answer yes or no, this page updates by itself.
                </p>
              </div>
            )}
          </div>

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
              plain
            >
              <BulkSend
                key={picked.join()}
                requestId={id}
                preselected={pickedMatches.map((d) => d.id)}
                donors={matches.map((d) => ({ id: d.id, name: d.fullName, detail: `${d.area.name}, ${formatPhone(d.phone)}` }))}
              />
              {matchCount > matches.length && (
                <p className="border-t border-line bg-paper/60 px-5 py-3 text-sm text-muted">
                  Showing the first {matches.length}. Message some, and the next donors will appear.
                </p>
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
  plain,
  children,
}: {
  title: string;
  count: number;
  note?: string;
  /** The children bring their own list. */
  plain?: boolean;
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
      {plain ? children : <ul>{children}</ul>}
    </section>
  );
}
