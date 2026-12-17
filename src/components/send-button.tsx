"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { contactDonor } from "@/app/admin/request-actions";
import { SendIcon } from "./icons";

/**
 * Logs the contact on the server, then opens WhatsApp with the message ready.
 * The new tab is opened straight away (inside the tap) so pop-up blockers allow it, then pointed at WhatsApp.
 */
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

  function send() {
    setError(null);
    const tab = window.open("about:blank", "_blank");
    startTransition(async () => {
      const result = await contactDonor(requestId, donorId);
      if (result.ok) {
        if (tab) {
          tab.opener = null;
          tab.location.href = result.url;
        } else {
          window.location.href = result.url;
        }
      } else {
        tab?.close();
        setError(result.error);
      }
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col items-start gap-1 sm:items-end">
      <button
        type="button"
        onClick={send}
        disabled={pending}
        className={primary ? "button button-small" : "link-button"}
        aria-label={`${label}: ${name}`}
      >
        {primary && <SendIcon size={16} />}
        {pending ? "Opening…" : label}
      </button>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
    </div>
  );
}
