"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { createRequest } from "@/app/admin/request-actions";
import { BLOOD_GROUPS } from "@/lib/blood-groups";
import { initialRequestState, URGENCIES, type RequestField, type RequestFormState } from "@/lib/requests";

export function RequestForm() {
  const [state, formAction, pending] = useActionState(createRequest, initialRequestState);
  const formRef = useRef<HTMLFormElement>(null);
  const { values } = state;

  // A message disappears as soon as the person edits that field (until the next submit).
  const [cleared, setCleared] = useState<{ for: RequestFormState; fields: string[] }>({ for: state, fields: [] });
  const clearedFields = cleared.for === state ? cleared.fields : [];
  const errors = Object.fromEntries(
    Object.entries(state.errors).filter(([field]) => !clearedFields.includes(field)),
  ) as RequestFormState["errors"];

  useEffect(() => {
    if (Object.keys(errors).length === 0 && !state.formError) return;
    formRef.current
      ?.querySelector<HTMLElement>('[aria-invalid="true"], .chips[data-invalid="true"] input')
      ?.focus();
  }, [state, errors]);

  const err = (f: RequestField) => errors[f];
  const describedBy = (f: RequestField, hint?: boolean) =>
    [hint ? `${f}-hint` : null, err(f) ? `${f}-error` : null].filter(Boolean).join(" ") || undefined;

  return (
    <form
      ref={formRef}
      action={formAction}
      noValidate
      className="flex flex-col gap-9"
      onChange={(e) => {
        const name = (e.target as Element).getAttribute("name");
        if (name) setCleared((c) => ({ for: state, fields: [...(c.for === state ? c.fields : []), name] }));
      }}
    >
      <Section title="Blood needed">
        <fieldset className="flex flex-col gap-2.5" aria-describedby={describedBy("bloodGroup")}>
          <legend className="label mb-2.5">Blood group</legend>
          <div className="chips grid grid-cols-4 gap-2.5" data-invalid={err("bloodGroup") ? "true" : undefined}>
            {BLOOD_GROUPS.map((g) => (
              <label key={g.value} className="chip">
                <input
                  type="radio"
                  name="bloodGroup"
                  value={g.value}
                  defaultChecked={values.bloodGroup === g.value}
                  aria-label={g.label.replace("−", " negative").replace("+", " positive")}
                />
                <span aria-hidden="true">{g.label}</span>
              </label>
            ))}
          </div>
          {err("bloodGroup") && (
            <p id="bloodGroup-error" className="error">
              {err("bloodGroup")}
            </p>
          )}
        </fieldset>

        <div className="sm:max-w-[calc(50%-0.625rem)]">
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
        </div>
      </Section>

      <Section title="Where and when">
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
                <input
                  type="radio"
                  name="urgency"
                  value={u.value}
                  defaultChecked={(values.urgency ?? "NORMAL") === u.value}
                />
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

        <div className="sm:max-w-[calc(50%-0.625rem)]">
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
        </div>
      </Section>

      <Section title="Who donors should ask for" note="optional">
        <div className="grid items-start gap-5 sm:grid-cols-2">
          <Field id="contactName" label="Name" error={err("contactName")}>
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
          <Field id="contactPhone" label="Phone number" error={err("contactPhone")}>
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
      </Section>

      <div className="flex flex-col gap-3">
        {state.formError && (
          <p role="alert" className="rounded-xl bg-problem-bg px-4 py-3 text-[0.9375rem] font-semibold text-problem">
            {state.formError}
          </p>
        )}
        <button type="submit" className="button" disabled={pending}>
          {pending ? "Saving…" : "Create request"}
        </button>
      </div>
    </form>
  );
}

function Section({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-5">
      <h3 className="font-display border-b border-line pb-3 text-[1.0625rem] font-bold tracking-tight">
        {title}
        {note && <span className="label-note font-sans text-sm"> ({note})</span>}
      </h3>
      {children}
    </section>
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
