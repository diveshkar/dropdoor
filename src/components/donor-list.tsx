"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteDonors, setAvailability, setAvailabilityMany } from "@/app/admin/actions";
import { DownloadIcon } from "./icons";
import { RecordDonationButton } from "./record-donation-button";

export type DonorRow = {
  id: string;
  name: string;
  phone: string;
  phoneText: string;
  group: string;
  area: string;
  /** Set while the donor is in the 4 month wait. */
  readyFrom: string | null;
  available: boolean;
};

/** Desktop table columns: tick, name and phone, group, area, status, actions. Shared by the header and every row. */
const COLUMNS =
  "xl:grid xl:grid-cols-[1.375rem_minmax(0,1.5fr)_minmax(0,1.1fr)_3rem_minmax(0,1.5fr)_11rem_21rem] xl:items-center xl:gap-4";

/** The donor rows, with tick boxes for doing one thing to many donors at once. */
export function DonorList({
  rows,
  matching,
  filtered,
  csvHref,
  openRequests,
}: {
  rows: DonorRow[];
  matching: number;
  filtered: boolean;
  csvHref: string;
  openRequests: { id: string; label: string }[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [ticked, setTicked] = useState<string[]>([]);
  const [confirming, setConfirming] = useState(false);

  // Rows can disappear (deleted, filtered away), so only count ticks that are still on screen.
  const selected = ticked.filter((id) => rows.some((r) => r.id === id));
  const all = rows.length > 0 && selected.length === rows.length;

  function select(ids: string[]) {
    setTicked(ids);
    setConfirming(false);
  }

  function run(job: () => Promise<void>) {
    startTransition(async () => {
      await job();
      select([]);
    });
  }

  return (
    <>
      <div className="sticky top-0 z-10 border-b border-line bg-paper lg:top-[4.5rem]">
        <div className="flex min-h-[3.5rem] flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2 sm:px-5">
          <label className="flex cursor-pointer items-center gap-3 text-sm font-semibold">
            <input
              type="checkbox"
              className="check !mt-0"
              checked={all}
              ref={(el) => {
                if (el) el.indeterminate = selected.length > 0 && !all;
              }}
              onChange={() => select(all ? [] : rows.map((r) => r.id))}
              aria-label="Select everyone on this page"
            />
            {selected.length > 0
              ? `${selected.length} selected`
              : `${matching} ${matching === 1 ? "donor" : "donors"}`}
          </label>

          {selected.length === 0 ? (
            <>
              {filtered && (
                <Link href="/admin" className="link-button">
                  Clear filters
                </Link>
              )}
              <a href={csvHref} className="link-button ml-auto gap-1.5">
                <DownloadIcon size={16} />
                Download CSV
              </a>
            </>
          ) : confirming ? (
            <div role="group" aria-label="Confirm delete" className="flex flex-wrap items-center gap-3">
              <span className="text-sm font-semibold text-problem">
                Delete {selected.length} {selected.length === 1 ? "donor" : "donors"} and their history for good?
              </span>
              <button
                type="button"
                className="button button-small button-danger"
                disabled={pending}
                onClick={() => run(() => deleteDonors(selected))}
              >
                {pending ? "Deleting…" : "Yes, delete"}
              </button>
              <button type="button" className="button button-quiet button-small" onClick={() => setConfirming(false)}>
                No
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              {openRequests.length > 0 ? (
                <select
                  className="input !min-h-10 !w-auto max-w-[16rem] text-sm font-semibold"
                  aria-label="Send a blood request to the selected donors"
                  value=""
                  onChange={(e) => router.push(`/admin/requests/${e.target.value}?pick=${selected.join(",")}`)}
                >
                  <option value="" disabled>
                    Send blood request…
                  </option>
                  {openRequests.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.label}
                    </option>
                  ))}
                </select>
              ) : (
                <Link href="/admin/requests/new" className="button button-small">
                  New blood request
                </Link>
              )}
              <button
                type="button"
                className="button button-quiet button-small"
                disabled={pending}
                onClick={() => run(() => setAvailabilityMany(selected, false))}
              >
                Mark unavailable
              </button>
              <button
                type="button"
                className="button button-quiet button-small"
                disabled={pending}
                onClick={() => run(() => setAvailabilityMany(selected, true))}
              >
                Mark available
              </button>
              <button
                type="button"
                className="button button-quiet button-small !text-problem"
                disabled={pending}
                onClick={() => setConfirming(true)}
              >
                Delete
              </button>
            </div>
          )}
        </div>
      </div>

      <ul>
        <li
          aria-hidden="true"
          className={`hidden border-b border-line px-5 py-2.5 text-[0.8125rem] font-semibold text-muted ${COLUMNS}`}
        >
          <span />
          <span>Name</span>
          <span>Phone</span>
          <span>Group</span>
          <span>Area</span>
          <span>Status</span>
          <span>Actions</span>
        </li>
        {rows.map((d) => {
          const checked = selected.includes(d.id);
          return (
            <li
              key={d.id}
              className={`flex items-start gap-3 border-b border-line px-4 py-3 last:border-b-0 sm:px-5 ${
                checked ? "bg-harbour-soft" : ""
              } ${COLUMNS}`}
            >
              <input
                type="checkbox"
                className="check"
                checked={checked}
                onChange={() => select(checked ? selected.filter((id) => id !== d.id) : [...selected, d.id])}
                aria-label={`Select ${d.name}`}
              />
              <div className="flex min-w-0 flex-1 flex-col gap-2 md:grid md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_auto] md:items-center md:gap-4 xl:contents">
                <div className="flex items-start justify-between gap-3 xl:contents">
                  <div className="min-w-0 xl:contents">
                    <p className="truncate font-semibold">{d.name}</p>
                    <a href={`tel:${d.phone}`} className="text-[0.9375rem] text-muted underline-offset-4 hover:underline">
                      {d.phoneText}
                    </a>
                  </div>
                  <span className="font-display text-xl font-bold text-blood xl:hidden">{d.group}</span>
                </div>
                <span className="font-display hidden text-xl font-bold text-blood xl:block">{d.group}</span>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 md:flex-col md:items-start xl:contents">
                  <span className="text-[0.9375rem] text-muted">{d.area}</span>
                  <span className="flex flex-wrap items-center gap-1.5">
                    <Status row={d} />
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 xl:grid xl:grid-cols-[9.75rem_2.5rem_minmax(0,1fr)]">
                  {d.readyFrom ? (
                    <span className="hidden xl:block" />
                  ) : (
                    <RecordDonationButton donorId={d.id} name={d.name} />
                  )}
                  <Link href={`/admin/donors/${d.id}`} className="link-button" aria-label={`Edit ${d.name}`}>
                    Edit
                  </Link>
                  <button
                    type="button"
                    className="link-button whitespace-nowrap"
                    disabled={pending}
                    onClick={() => startTransition(() => setAvailability(d.id, !d.available))}
                  >
                    {d.available ? "Mark unavailable" : "Mark available"}
                  </button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}

/** A donor can be both waiting and unavailable; showing only one of them hid the other. */
function Status({ row }: { row: DonorRow }) {
  if (!row.readyFrom && row.available) return <span className="pill pill-ok">Ready now</span>;
  return (
    <>
      {row.readyFrom && <span className="pill pill-wait">Ready from {row.readyFrom}</span>}
      {!row.available && <span className="pill pill-off">Unavailable</span>}
    </>
  );
}
