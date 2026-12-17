import type { RequestStatus, ResponseStatus, Urgency } from "@/generated/prisma/enums";

export function UrgencyPill({ urgency }: { urgency: Urgency }) {
  if (urgency === "NORMAL") return null;
  return urgency === "CRITICAL" ? (
    <span className="pill pill-critical">Critical</span>
  ) : (
    <span className="pill pill-wait">Urgent</span>
  );
}

export function RequestStatusPill({ status }: { status: RequestStatus }) {
  if (status === "OPEN") return <span className="pill pill-ok">Open</span>;
  return <span className="pill pill-off">{status === "FULFILLED" ? "Fulfilled" : "Cancelled"}</span>;
}

export function ResponsePill({ status }: { status: ResponseStatus }) {
  if (status === "ACCEPTED") return <span className="pill pill-ok">Can come</span>;
  if (status === "DECLINED") return <span className="pill pill-off">Can&rsquo;t come</span>;
  return <span className="pill pill-wait">Waiting for reply</span>;
}

/** The blood group as a square badge: the one place red appears on a request. */
export function GroupBadge({ label, size = "md" }: { label: string; size?: "md" | "lg" }) {
  const dims = size === "lg" ? "h-16 w-16 rounded-2xl text-[1.625rem]" : "h-12 w-12 rounded-xl text-[1.125rem]";
  return (
    <span
      className={`grid shrink-0 place-items-center bg-blood-soft font-display font-bold tracking-tight text-blood ${dims}`}
    >
      {label}
    </span>
  );
}

/** How many of the units needed have a donor who said yes. */
export function Progress({ done, total }: { done: number; total: number }) {
  const pct = total > 0 ? Math.min(100, Math.round((done / total) * 100)) : 0;
  return (
    <div className="flex flex-col gap-1.5">
      <div
        role="progressbar"
        aria-label="Donors confirmed"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={Math.min(done, total)}
        className="h-2 overflow-hidden rounded-full bg-line"
      >
        <div className="h-full rounded-full bg-harbour" style={{ width: `${pct}%` }} />
      </div>
      <p className="text-sm font-semibold">
        {done} of {total} confirmed
      </p>
    </div>
  );
}

/** "2 can come, 5 waiting, 1 can't" */
export function tally(responses: { responseStatus: ResponseStatus }[]) {
  const yes = responses.filter((r) => r.responseStatus === "ACCEPTED").length;
  const no = responses.filter((r) => r.responseStatus === "DECLINED").length;
  const waiting = responses.length - yes - no;
  return { yes, no, waiting, total: responses.length };
}
