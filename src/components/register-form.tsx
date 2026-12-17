"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useRef, useState } from "react";
import { AREAS } from "@/lib/areas";
import { BLOOD_GROUPS } from "@/lib/blood-groups";
import { initialRegisterState, type RegisterField, type RegisterState, type RegisterValues } from "@/lib/form-state";
import { DonorCard } from "./donor-card";
import { Agreement, Field } from "./form-parts";

type Props = {
  action: (prev: RegisterState, formData: FormData) => Promise<RegisterState>;
  /** Leave both out when editing: the agreements were given at registration. */
  healthText?: React.ReactNode;
  consentText?: React.ReactNode;
  initialValues?: RegisterValues;
  submitLabel: string;
  pendingLabel: string;
  /** Sits under the blood fields. */
  note?: React.ReactNode;
  /** Sits in the last column, under the card. */
  history?: React.ReactNode;
};

/** Pages stay alive after you leave them, so start a fresh form on every new visit, not with the last donor's details. */
export function RegisterForm(props: Props) {
  const { bfcacheId } = useRouter();
  return <Fields key={bfcacheId} {...props} />;
}

/** The admin's donor form: who they are, their blood, then the card and the button. One screen on a laptop. */
function Fields({ action, healthText, consentText, initialValues, submitLabel, pendingLabel, note, history }: Props) {
  const [state, formAction, pending] = useActionState(action, initialRegisterState);
  const formRef = useRef<HTMLFormElement>(null);
  // Until the server answers, show what is already saved (editing) or nothing (adding).
  const values = state === initialRegisterState ? (initialValues ?? {}) : state.values;

  // React resets a form after every submit, and a dropdown goes back to its first option. Remounting the form on
  // each server answer makes every field start from what the person typed.
  const [seenState, setSeenState] = useState(state);
  const [formKey, setFormKey] = useState(0);
  // What has been typed since the last answer: drives the card, and hides a field's error once it is edited.
  const [edits, setEdits] = useState<{ for: RegisterState; values: RegisterValues }>({ for: state, values: {} });
  if (seenState !== state) {
    setSeenState(state);
    setFormKey((k) => k + 1);
  }
  const typed = edits.for === state ? edits.values : {};
  const draft = { ...values, ...typed };
  const group = BLOOD_GROUPS.find((g) => g.value === draft.bloodGroup)?.label;

  const err = (f: RegisterField) => (f in typed ? undefined : state.errors[f]);
  const describedBy = (f: RegisterField, hint?: boolean) =>
    [hint ? `${f}-hint` : null, err(f) ? `${f}-error` : null].filter(Boolean).join(" ") || undefined;

  // After a failed submit, move focus to the first thing that needs fixing.
  useEffect(() => {
    if (Object.keys(state.errors).length === 0 && !state.formError) return;
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"], .chips[data-invalid="true"] input')?.focus();
  }, [state]);

  return (
    <form
      key={formKey}
      ref={formRef}
      action={formAction}
      noValidate
      className="sheet"
      onChange={(e) => {
        const t = e.target as unknown as HTMLInputElement;
        if (!t.name) return;
        const value = t.type === "checkbox" ? (t.checked ? "on" : "") : t.value;
        setEdits((d) => ({ for: state, values: { ...(d.for === state ? d.values : {}), [t.name]: value } }));
      }}
    >
      <section>
        <h2 className="sheet-title">About them</h2>
        <Field id="fullName" label="Full name" error={err("fullName")}>
          <input
            id="fullName"
            name="fullName"
            type="text"
            autoComplete="off"
            defaultValue={values.fullName}
            aria-invalid={err("fullName") ? true : undefined}
            aria-describedby={describedBy("fullName")}
            className="input"
          />
        </Field>
        <Field id="phone" label="Mobile number" hint="Their WhatsApp or SMS number." error={err("phone")}>
          <input
            id="phone"
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="off"
            placeholder="077 123 4567"
            defaultValue={values.phone}
            aria-invalid={err("phone") ? true : undefined}
            aria-describedby={describedBy("phone", true)}
            className="input"
          />
        </Field>
        <Field id="area" label="Where do they live?" error={err("area")}>
          <select
            id="area"
            name="area"
            required
            defaultValue={values.area ?? ""}
            autoComplete="off"
            aria-invalid={err("area") ? true : undefined}
            aria-describedby={describedBy("area")}
            className="input"
          >
            <option value="" disabled>
              Choose an area
            </option>
            {AREAS.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
        </Field>
        <Field id="dateOfBirth" label="Date of birth" error={err("dateOfBirth")}>
          <input
            id="dateOfBirth"
            name="dateOfBirth"
            type="date"
            autoComplete="off"
            defaultValue={values.dateOfBirth}
            aria-invalid={err("dateOfBirth") ? true : undefined}
            aria-describedby={describedBy("dateOfBirth")}
            className="input"
          />
        </Field>
      </section>

      <section>
        <h2 className="sheet-title">Blood</h2>
        <fieldset className="flex flex-col gap-2.5" aria-describedby={describedBy("bloodGroup")}>
          <legend className="label mb-2.5">Blood group</legend>
          <div className="chips chips-tall grid grid-cols-4 gap-2.5" data-invalid={err("bloodGroup") ? "true" : undefined}>
            {BLOOD_GROUPS.map((g) => (
              <label key={g.value} className="chip">
                <input
                  type="radio"
                  name="bloodGroup"
                  value={g.value}
                  defaultChecked={values.bloodGroup === g.value}
                  aria-label={g.label.replace("\u2212", " negative").replace("+", " positive")}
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
        <Field
          id="lastDonationDate"
          label="Last time they gave blood"
          note="optional"
          hint="Leave this empty if they never have."
          error={err("lastDonationDate")}
        >
          <input
            id="lastDonationDate"
            name="lastDonationDate"
            type="date"
            defaultValue={values.lastDonationDate}
            aria-invalid={err("lastDonationDate") ? true : undefined}
            aria-describedby={describedBy("lastDonationDate", true)}
            className="input"
          />
        </Field>
        {note}
      </section>

      <section className="bg-paper/50">
        <DonorCard data={draft} groupLabel={group} voice="they" className="border border-line" />
        {healthText && consentText && (
          <div className="flex flex-col gap-4">
            <Agreement id="healthDeclared" error={err("healthDeclared")} defaultChecked={values.healthDeclared === "on"}>
              {healthText}
            </Agreement>
            <Agreement id="consent" error={err("consent")} defaultChecked={values.consent === "on"}>
              {consentText}
            </Agreement>
          </div>
        )}
        {history}
        <div className="mt-auto flex flex-col gap-3 pt-1">
          {state.formError && (
            <p role="alert" className="rounded-xl bg-problem-bg px-4 py-3 text-[0.9375rem] font-semibold text-problem">
              {state.formError}
            </p>
          )}
          <button type="submit" className="button" disabled={pending}>
            {pending ? pendingLabel : submitLabel}
          </button>
        </div>
      </section>
    </form>
  );
}
