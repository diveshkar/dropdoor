"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { deleteDonorAndReturn } from "@/app/admin/actions";

function Yes() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="button button-small button-danger" disabled={pending}>
      {pending ? "Deleting…" : "Yes, delete"}
    </button>
  );
}

export function DeleteDonorButton({ donorId, name }: { donorId: string; name: string }) {
  const [confirming, setConfirming] = useState(false);

  if (!confirming) {
    return (
      <button type="button" className="button button-quiet button-small !text-problem" onClick={() => setConfirming(true)}>
        Delete donor
      </button>
    );
  }

  return (
    <form action={deleteDonorAndReturn.bind(null, donorId)} className="flex flex-wrap items-center gap-3">
      <span className="text-sm font-semibold text-problem">Delete {name} and their history for good?</span>
      <Yes />
      <button type="button" className="button button-quiet button-small" onClick={() => setConfirming(false)}>
        No
      </button>
    </form>
  );
}
