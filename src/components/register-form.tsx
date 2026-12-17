"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { AREAS } from "@/lib/areas";
import { BLOOD_GROUPS } from "@/lib/blood-groups";
import { initialRegisterState, type RegisterField, type RegisterState } from "@/lib/form-state";
import { Agreement, Field, Section } from "./form-parts";

type RegisterFormProps = {
  action: (prev: RegisterState, formData: FormData) => Promise<RegisterState>;
  healthText: React.ReactNode;
  consentText: React.ReactNode;
  submitLabel?: string;
  pendingLabel?: string;
  /** Public form only: the hidden trap field for bots. */
  honeypot?: boolean;
  /** Who the labels talk about: the donor ("you") or someone the admin is entering ("they"). */
  voice?: "you" | "they";
};

export function RegisterForm({
  action,
  healthText,
  consentText,
  submitLabel = "Register as a donor",
  pendingLabel = "Registering…",
  honeypot = false,
  voice = "you",
}: RegisterFormProps) {
  const words =
    voice === "you"
      ? { phoneHint: "We message you here on WhatsApp or SMS.", area: "Where do you live?", last: "Last time you gave blood", never: "Leave this empty if you never have." }
      : { phoneHint: "Their WhatsApp or SMS number.", area: "Where do they live?", last: "Last time they gave blood", never: "Leave this empty if they never have." };
  const [state, formAction, pending] = useActionState(action, initialRegisterState);
  const formRef = useRef<HTMLFormElement>(null);
  const { values } = state;

  // React resets a form after every submit, and a dropdown goes back to its first option. Remounting the form on
  // each server answer makes every field start from what the person typed.
  const [seenState, setSeenState] = useState(state);
  const [formKey, setFormKey] = useState(0);
  if (seenState !== state) {
    setSeenState(state);
    setFormKey((k) => k + 1);
  }

  // A message disappears as soon as the person edits that field (until the next submit).
  const [cleared, setCleared] = useState<{ for: RegisterState; fields: string[] }>({ for: state, fields: [] });
  const clearedFields = cleared.for === state ? cleared.fields : [];
  const errors = Object.fromEntries(
    Object.entries(state.errors).filter(([field]) => !clearedFields.includes(field)),
  ) as RegisterState["errors"];

  // After a failed submit, move focus to the first thing that needs fixing.
  useEffect(() => {
    if (Object.keys(errors).length === 0 && !state.formError) return;
    const target = formRef.current?.querySelector<HTMLElement>(
      '[aria-invalid="true"], .chips[data-invalid="true"] input',
    );
    target?.focus();
  }, [state, errors]);

  const err = (f: RegisterField) => errors[f];
  const describedBy = (f: RegisterField, hint?: boolean) =>
    [hint ? `${f}-hint` : null, err(f) ? `${f}-error` : null].filter(Boolean).join(" ") || undefined;

  return (
    <form
      key={formKey}
      ref={formRef}
      action={formAction}
      noValidate
      className="flex flex-col gap-9"
      onChange={(e) => {
        const name = (e.target as Element).getAttribute("name");
        if (name) setCleared((c) => ({ for: state, fields: [...(c.for === state ? c.fields : []), name] }));
      }}
    >
      {honeypot && (
        <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
          <label>
            Company
            <input type="text" name="company" tabIndex={-1} autoComplete="off" />
          </label>
        </div>
      )}

      <Section title={voice === "you" ? "About you" : "About them"}>
        <div className="grid items-start gap-5 sm:grid-cols-2">
          <Field id="fullName" label="Full name" error={err("fullName")}>
            <input
              id="fullName"
              name="fullName"
              type="text"
              autoComplete="name"
              defaultValue={values.fullName}
              aria-invalid={err("fullName") ? true : undefined}
              aria-describedby={describedBy("fullName")}
              className="input"
            />
          </Field>

          <Field id="phone" label="Mobile number" hint={words.phoneHint} error={err("phone")}>
            <input
              id="phone"
              name="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="077 123 4567"
              defaultValue={values.phone}
              aria-invalid={err("phone") ? true : undefined}
              aria-describedby={describedBy("phone", true)}
              className="input"
            />
          </Field>

          <Field id="area" label={words.area} error={err("area")}>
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
              autoComplete="bday"
              defaultValue={values.dateOfBirth}
              aria-invalid={err("dateOfBirth") ? true : undefined}
              aria-describedby={describedBy("dateOfBirth")}
              className="input"
            />
          </Field>
        </div>
      </Section>

      <Section title="Blood">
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

        <div className="sm:max-w-[calc(50%-0.625rem)]">
          <Field
            id="lastDonationDate"
            label={words.last}
            note="optional"
            hint={words.never}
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
        </div>
      </Section>

      <Section title={voice === "you" ? "Before you register" : "Confirm"}>
        <div className="flex flex-col gap-5 rounded-xl border border-line bg-surface p-4 sm:p-5">
          <Agreement id="healthDeclared" error={err("healthDeclared")} defaultChecked={values.healthDeclared === "on"}>
            {healthText}
          </Agreement>
          <Agreement id="consent" error={err("consent")} defaultChecked={values.consent === "on"}>
            {consentText}
          </Agreement>
        </div>
      </Section>

      <div className="flex flex-col gap-3">
        {state.formError && (
          <p role="alert" className="rounded-xl bg-problem-bg px-4 py-3 text-[0.9375rem] font-semibold text-problem">
            {state.formError}
          </p>
        )}
        <button type="submit" className="button" disabled={pending}>
          {pending ? pendingLabel : submitLabel}
        </button>
      </div>
    </form>
  );
}
