"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useRef, useState } from "react";
import { createRequest } from "@/app/admin/request-actions";
import { BLOOD_GROUPS } from "@/lib/blood-groups";
import { buildMessage } from "@/lib/outreach";
import {
  colomboLocalToDate,
  initialRequestState,
  URGENCIES,
  type RequestField,
  type RequestFormState,
  type RequestValues,
} from "@/lib/requests";

type Props = { ready: Record<string, number> };

/** A fresh form on every new visit: pages stay alive after you leave them. */
export function RequestForm(props: Props) {
  const { bfcacheId } = useRouter();
  return <Fields key={bfcacheId} {...props} />;
}

/** What is needed, where and when, then the message donors will get. Each group shows how many are ready. */
function Fields({ ready }: Props) {
  const [state, formAction, pending] = useActionState(createRequest, initialRequestState);
  const formRef = useRef<HTMLFormElement>(null);
  const { values } = state;

  // What has been typed since the last answer: drives the preview, and hides a field's error once it is edited.
  const [edits, setEdits] = useState<{ for: RequestFormState; values: RequestValues }>({ for: state, values: {} });
  const typed = edits.for === state ? edits.values : {};
  const draft = { unitsNeeded: "1", urgency: "NORMAL", ...values, ...typed };

  useEffect(() => {
    if (Object.keys(state.errors).length === 0 && !state.formError) return;
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"], .chips[data-invalid="true"] input')?.focus();
  }, [state]);

  const err = (f: RequestField) => (f in typed ? undefined : state.errors[f]);
  const describedBy = (f: RequestField, hint?: boolean) =>
    [hint ? `${f}-hint` : null, err(f) ? `${f}-error` : null].filter(Boolean).join(" ") || undefined;

  const group = BLOOD_GROUPS.find((g) => g.value === draft.bloodGroup);
  const preview = buildMessage({
    firstName: "Kumar",
    groupLabel: group?.label ?? "…",
    units: Number(draft.unitsNeeded) || 1,
    location: draft.hospitalOrLocation?.trim() || "…",
    urgency: URGENCIES.find((u) => u.value === draft.urgency)?.value ?? "NORMAL",
    neededBy: draft.neededBy ? colomboLocalToDate(draft.neededBy) : null,
    link: "(their private reply link)",
  });

  return (
    <form
      ref={formRef}
      action={formAction}
      noValidate
      className="sheet"
      onChange={(e) => {
        const t = e.target as unknown as HTMLInputElement;
        if (t.name) setEdits((d) => ({ for: state, values: { ...(d.for === state ? d.values : {}), [t.name]: t.value } }));
      }}
    >
      <section>
        <h2 className="sheet-title">Blood needed</h2>
        <fieldset className="flex flex-col gap-2.5" aria-describedby={describedBy("bloodGroup")}>
          <legend className="label mb-2.5">Blood group, with donors ready now</legend>
          <div className="chips chips-count grid grid-cols-4 gap-2.5" data-invalid={err("bloodGroup") ? "true" : undefined}>
            {BLOOD_GROUPS.map((g) => (
              <label key={g.value} className="chip">
                <input
                  type="radio"
                  name="bloodGroup"
                  value={g.value}
                  defaultChecked={values.bloodGroup === g.value}
                  aria-label={`${g.label.replace("−", " negative").replace("+", " positive")}, ${ready[g.value] ?? 0} ready`}
                />
                <span aria-hidden="true">
                  {g.label}
                  <small>{ready[g.value] ?? 0} ready</small>
                </span>
              </label>
            ))}
          </div>
          {err("bloodGroup") && (
            <p id="bloodGroup-error" className="error">
              {err("bloodGroup")}
            </p>
          )}
          {group && !ready[group.value] && (
            <p role="status" className="rounded-xl bg-[var(--wait-bg)] px-4 py-3 text-sm font-semibold text-[var(--wait-ink)]">
              No ready donors in this group. Call the blood bank as well.
            </p>
          )}
        </fieldset>
        <Field id="unitsNeeded" label="Units needed" hint="One donor gives one unit." error={err("unitsNeeded")}>
          <input
            id="unitsNeeded"
            name="unitsNeeded"
            type="number"
            inputMode="numeric"
            min={1}
            max={20}
            defaultValue={values.unitsNeeded ?? "1"}
            aria-invalid={err("unitsNeeded") ? true : undefined}
            aria-describedby={describedBy("unitsNeeded", true)}
            className="input"
          />
        </Field>
      </section>

      <section>
        <h2 className="sheet-title">Where and when</h2>
        <Field id="hospitalOrLocation" label="Hospital or place" error={err("hospitalOrLocation")}>
          <input
            id="hospitalOrLocation"
            name="hospitalOrLocation"
            type="text"
            autoComplete="off"
            placeholder="Trincomalee General Hospital"
            defaultValue={values.hospitalOrLocation}
            aria-invalid={err("hospitalOrLocation") ? true : undefined}
            aria-describedby={describedBy("hospitalOrLocation")}
            className="input"
          />
        </Field>
        <fieldset className="flex flex-col gap-2.5" aria-describedby={describedBy("urgency", true)}>
          <legend className="label mb-2.5">How urgent?</legend>
          <div className="chips grid grid-cols-3 gap-2.5" data-invalid={err("urgency") ? "true" : undefined}>
            {URGENCIES.map((u) => (
              <label key={u.value} className="chip chip-text">
                <input type="radio" name="urgency" value={u.value} defaultChecked={(values.urgency ?? "NORMAL") === u.value} />
                <span>{u.label}</span>
              </label>
            ))}
          </div>
          <p id="urgency-hint" className="hint">
            Normal: within a few days. Urgent: today. Critical: right now.
          </p>
          {err("urgency") && (
            <p id="urgency-error" className="error">
              {err("urgency")}
            </p>
          )}
        </fieldset>
        <Field
          id="neededBy"
          label="Needed by"
          note="optional"
          hint="Sri Lanka time. Leave empty if there is no deadline."
          error={err("neededBy")}
        >
          <input
            id="neededBy"
            name="neededBy"
            type="datetime-local"
            defaultValue={values.neededBy}
            aria-invalid={err("neededBy") ? true : undefined}
            aria-describedby={describedBy("neededBy", true)}
            className="input"
          />
        </Field>
      </section>

      <section className="bg-paper/50">
        <h2 className="sheet-title">Who donors ask for</h2>
        <div className="grid items-start gap-3 sm:grid-cols-2">
          <Field id="contactName" label="Name" note="optional" error={err("contactName")}>
            <input
              id="contactName"
              name="contactName"
              type="text"
              autoComplete="off"
              defaultValue={values.contactName}
              aria-invalid={err("contactName") ? true : undefined}
              aria-describedby={describedBy("contactName")}
              className="input"
            />
          </Field>
          <Field id="contactPhone" label="Phone" note="optional" error={err("contactPhone")}>
            <input
              id="contactPhone"
              name="contactPhone"
              type="tel"
              inputMode="tel"
              autoComplete="off"
              defaultValue={values.contactPhone}
              aria-invalid={err("contactPhone") ? true : undefined}
              aria-describedby={describedBy("contactPhone")}
              className="input"
            />
          </Field>
        </div>
        <p className="hint -mt-2">A donor sees this only after they say they can come.</p>
        <div className="flex flex-col gap-2">
          <p className="label">The message donors get</p>
          <p className="whitespace-pre-line break-words rounded-2xl rounded-tl-sm border border-line bg-[var(--ok-bg)] p-4 text-[0.9375rem]">
            {preview}
          </p>
          <p className="hint">Each donor sees their own name and reply link. Nothing is sent until you choose who.</p>
        </div>
        <div className="mt-auto flex flex-col gap-3 pt-1">
          {state.formError && (
            <p role="alert" className="rounded-xl bg-problem-bg px-4 py-3 text-[0.9375rem] font-semibold text-problem">
              {state.formError}
            </p>
          )}
          <button type="submit" className="button" disabled={pending}>
            {pending ? "Saving…" : "Create request"}
          </button>
        </div>
      </section>
    </form>
  );
}

function Field({
  id,
  label,
  note,
  hint,
  error,
  children,
}: {
  id: RequestField;
  label: string;
  note?: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="label">
        {label}
        {note && <span className="label-note"> ({note})</span>}
      </label>
      {children}
      {hint && !error && (
        <p id={`${id}-hint`} className="hint">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="error">
          {error}
        </p>
      )}
    </div>
  );
}
