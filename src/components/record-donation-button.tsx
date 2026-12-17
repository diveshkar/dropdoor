"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { recordDonation } from "@/app/admin/actions";

function Yes() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="button button-small" disabled={pending}>
      {pending ? "Saving…" : "Yes, record"}
    </button>
  );
}

/** Two taps on purpose: a donation locks the donor out for 4 months, so a stray tap must not do it. */
export function RecordDonationButton({ donorId, name }: { donorId: string; name: string }) {
  const [confirming, setConfirming] = useState(false);

  if (!confirming) {
    return (
      <button
        type="button"
        className="button button-quiet button-small whitespace-nowrap"
        onClick={() => setConfirming(true)}
        aria-label={`Record donation for ${name}`}
      >
        Record donation
      </button>
    );
  }

  return (
    <form
      action={recordDonation.bind(null, donorId)}
      className="flex flex-wrap items-center gap-x-3 gap-y-2"
      aria-label={`Confirm donation for ${name}`}
    >
      <span className="text-sm font-semibold">Gave blood today?</span>
      <span className="flex items-center gap-2">
        <Yes />
        <button type="button" className="button button-quiet button-small" onClick={() => setConfirming(false)}>
          No
        </button>
      </span>
    </form>
  );
}
