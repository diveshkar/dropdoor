"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { SendIcon } from "./icons";
import { openWhatsApp, SendButton } from "./send-button";

export type Match = { id: string; name: string; detail: string };

/**
 * The ready donors for a request, with tick boxes. WhatsApp can't be sent to many people from a link, so the
 * ticked donors are lined up and the admin taps once for each: the message is already written.
 */
export function BulkSend({ requestId, donors, preselected }: { requestId: string; donors: Match[]; preselected: string[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [ticked, setTicked] = useState<string[]>(preselected);
  const [queue, setQueue] = useState<{ list: Match[]; at: number; sent: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [blockedUrl, setBlockedUrl] = useState<string | null>(null);

  const selected = donors.filter((d) => ticked.includes(d.id));
  const all = donors.length > 0 && selected.length === donors.length;
  const current = queue?.list[queue.at];

  function move(sent: boolean) {
    setError(null);
    setQueue((q) => q && { ...q, at: q.at + 1, sent: q.sent + (sent ? 1 : 0) });
  }

  function openNext(donor: Match) {
    setError(null);
    setBlockedUrl(null);
    startTransition(async () => {
      const result = await openWhatsApp(requestId, donor.id);
      if (result.ok) {
        setBlockedUrl(result.blockedUrl ?? null);
        setTicked((t) => t.filter((id) => id !== donor.id));
        move(true);
      } else {
        setError(result.error);
      }
      router.refresh();
    });
  }

  return (
    <>
      {queue && (
        // Pinned to the bottom of the screen: the lists above change after every message, the buttons must not move.
        <div
          role="region"
          aria-label="Send queue"
          className="fixed inset-x-0 bottom-0 z-20 flex flex-col gap-2 border-t-2 border-harbour bg-harbour-soft px-5 py-4 shadow-[0_-12px_32px_-16px_rgb(0_0_0/0.35)] lg:px-8"
        >
          {current ? (
            <>
              <p className="text-sm font-semibold text-muted">
                Message {queue.at + 1} of {queue.list.length}
              </p>
              <p className="font-semibold">
                {current.name} <span className="font-normal text-muted">· {current.detail}</span>
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" className="button button-small" disabled={pending} onClick={() => openNext(current)}>
                  <SendIcon size={16} />
                  {pending ? "Opening…" : "Open WhatsApp"}
                </button>
                <button type="button" className="button button-quiet button-small" disabled={pending} onClick={() => move(false)}>
                  Skip
                </button>
                <button type="button" className="link-button" disabled={pending} onClick={() => setQueue(null)}>
                  Stop
                </button>
              </div>
              <p className="text-sm text-muted">Press send in WhatsApp, then come back here for the next one.</p>
            </>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p role="status" className="font-semibold">
                Done. WhatsApp opened for {queue.sent} of {queue.list.length}.
              </p>
              <button type="button" className="button button-quiet button-small" onClick={() => setQueue(null)}>
                Close
              </button>
            </div>
          )}
          {blockedUrl && (
            <a href={blockedUrl} target="_blank" rel="noreferrer" className="link-button">
              Your browser blocked the last tab. Open that message
            </a>
          )}
          {error && (
            <p role="alert" className="error">
              {error}
            </p>
          )}
        </div>
      )}

      {donors.length === 0 ? (
        <p className="px-5 py-6 text-muted">No donors to message right now.</p>
      ) : (
        <>
          <div className="flex min-h-[3.5rem] flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-2">
            <label className="flex cursor-pointer items-center gap-3 text-sm font-semibold">
              <input
                type="checkbox"
                className="check !mt-0"
                checked={all}
                ref={(el) => {
                  if (el) el.indeterminate = selected.length > 0 && !all;
                }}
                onChange={() => setTicked(all ? [] : donors.map((d) => d.id))}
              />
              {selected.length > 0 ? `${selected.length} selected` : "Select all"}
            </label>
            {selected.length > 0 && (
              <button
                type="button"
                className="button button-small"
                onClick={() => {
                  setError(null);
                  setBlockedUrl(null);
                  setQueue({ list: selected, at: 0, sent: 0 });
                }}
              >
                <SendIcon size={16} />
                Send to {selected.length} selected
              </button>
            )}
          </div>
          <ul className="2xl:grid 2xl:grid-cols-2">
            {donors.map((d) => (
              <li
                key={d.id}
                className="flex items-center justify-between gap-4 border-b border-line px-5 py-3 2xl:odd:border-r"
              >
                <label className="flex min-w-0 cursor-pointer items-center gap-3">
                  <input
                    type="checkbox"
                    className="check !mt-0"
                    checked={ticked.includes(d.id)}
                    onChange={() => setTicked((t) => (t.includes(d.id) ? t.filter((id) => id !== d.id) : [...t, d.id]))}
                  />
                  <span className="flex min-w-0 flex-col">
                    <span className="font-semibold">{d.name}</span>
                    <span className="text-[0.9375rem] text-muted">{d.detail}</span>
                  </span>
                </label>
                <SendButton requestId={requestId} donorId={d.id} name={d.name} label="Send" />
              </li>
            ))}
          </ul>
        </>
      )}
      {/* Room to scroll the last donors clear of the pinned panel. */}
      {queue && <div aria-hidden="true" className="h-44" />}
    </>
  );
}
