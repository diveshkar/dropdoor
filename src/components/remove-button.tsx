"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { removeDonor } from "@/app/actions";

function ConfirmButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="button" disabled={pending}>
      {pending ? "Removing\u2026" : "Yes, remove me"}
    </button>
  );
}

export function RemoveButton({ token }: { token: string }) {
  const [confirming, setConfirming] = useState(false);

  if (!confirming) {
    return (
      <button type="button" className="button button-quiet" onClick={() => setConfirming(true)}>
        Remove me from the list
      </button>
    );
  }

  return (
    <div className="flex flex-col gap-4" role="group" aria-label="Confirm removal">
      <p className="text-[0.9375rem]">This permanently deletes your details. Remove them?</p>
      <form action={removeDonor.bind(null, token)} className="flex flex-col gap-3">
        <ConfirmButton />
        <button type="button" className="button button-quiet" onClick={() => setConfirming(false)}>
          Keep me on the list
        </button>
      </form>
    </div>
  );
}
