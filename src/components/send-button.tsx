"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { contactDonor } from "@/app/admin/request-actions";
import { SendIcon } from "./icons";

/**
 * Logs the contact on the server, then opens WhatsApp with the message ready.
 * Call it straight from a click: the new tab is opened before anything is awaited so pop-up blockers allow it,
 * then pointed at WhatsApp. If the browser still blocks it, `blockedUrl` is returned to show as a link.
 */
export async function openWhatsApp(
  requestId: string,
  donorId: string,
): Promise<{ ok: true; blockedUrl?: string } | { ok: false; error: string }> {
  const tab = window.open("about:blank", "_blank");
  const result = await contactDonor(requestId, donorId);
  if (!result.ok) {
    tab?.close();
    return result;
  }
  if (!tab) return { ok: true, blockedUrl: result.url };
  tab.opener = null;
  tab.location.href = result.url;
  return { ok: true };
}

export function SendButton({
  requestId,
  donorId,
  name,
  label = "Send on WhatsApp",
  primary = true,
}: {
  requestId: string;
  donorId: string;
  name: string;
  label?: string;
  primary?: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [blockedUrl, setBlockedUrl] = useState<string | null>(null);

  function send() {
    setError(null);
    setBlockedUrl(null);
    startTransition(async () => {
      const result = await openWhatsApp(requestId, donorId);
      if (!result.ok) setError(result.error);
      else setBlockedUrl(result.blockedUrl ?? null);
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col items-start gap-1 sm:items-end">
      <button
        type="button"
        onClick={send}
        disabled={pending}
        className={primary ? "button button-quiet button-small" : "link-button"}
        aria-label={`${label}: ${name}`}
      >
        {primary && <SendIcon size={16} />}
        {pending ? "Opening…" : label}
      </button>
      {blockedUrl && (
        <a href={blockedUrl} target="_blank" rel="noreferrer" className="link-button">
          Your browser blocked the tab. Open WhatsApp
        </a>
      )}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
    </div>
  );
}
