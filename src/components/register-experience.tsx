"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useRef, useState } from "react";
import { AREAS } from "@/lib/areas";
import { BLOOD_GROUPS } from "@/lib/blood-groups";
import { COOLDOWN_MONTHS } from "@/lib/eligibility";
import { formatPhone } from "@/lib/format";
import { initialRegisterState, REGISTER_FIELDS, type RegisterField, type RegisterState } from "@/lib/form-state";
import { normalizeSriLankanPhone } from "@/lib/phone";
import { MAX_AGE, MIN_AGE, validateRegistration } from "@/lib/validation";
import { Brand } from "./brand";
import { DonorCard } from "./donor-card";
import { Agreement, Field } from "./form-parts";
import { CheckIcon } from "./icons";

type Data = Partial<Record<RegisterField, string>>;
type Errors = Partial<Record<RegisterField, string>>;

/** One question (or one small group of questions) per screen. */
const STEPS: { label: string; title: string; help: string; fields: RegisterField[] }[] = [
  {
    label: "Blood group",
    title: "What’s your blood group?",
    help: "Pick the one you know. It’s how we find you when someone needs it. Not sure? A clinic or an old lab report will tell you.",
    fields: ["bloodGroup"],
  },
  {
    label: "Your details",
    title: "Who should we message?",
    help: "Your name, and the mobile number we use for WhatsApp or SMS.",
    fields: ["fullName", "phone"],
  },
  {
    label: "About you",
    title: "A little about you",
    help: "This tells us where you are, and when you can next donate.",
    fields: ["area", "dateOfBirth", "lastDonationDate"],
  },
  {
    label: "Confirm",
    title: "Check and confirm",
    help: "One last look. You can change anything before you register.",
    fields: ["healthDeclared", "consent"],
  },
];
const LAST = STEPS.length - 1;

const PROMISES = [
  "It takes about two minutes.",
  "Only approved coordinators can see your details.",
  "You can ask to be removed at any time.",
];

type Props = {
  action: (prev: RegisterState, formData: FormData) => Promise<RegisterState>;
  healthText: React.ReactNode;
  consentText: React.ReactNode;
};

/** A fresh form on every new visit, so the next person on a shared phone never sees the last one's answers. */
export function RegisterExperience(props: Props) {
  const { bfcacheId } = useRouter();
  return <Screen key={bfcacheId} {...props} />;
}

/** The whole public registration screen: brand panel with a live donor card, and the step-by-step form. */
function Screen({ action, healthText, consentText }: Props) {
  const [state, formAction, pending] = useActionState(action, initialRegisterState);
  const formRef = useRef<HTMLFormElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  const [step, setStep] = useState(0);
  const [data, setData] = useState<Data>(state.values);
  const [errors, setErrors] = useState<Errors>({});
  const [focusTick, setFocusTick] = useState(0);
  // React resets a form after every submit (a dropdown goes back to its first option), so remount it on each
  // server answer: every field then starts from what the person typed.
  const [formKey, setFormKey] = useState(0);

  // When the server answers with problems, show them and go to the first step that has one.
  const [seen, setSeen] = useState(state);
  if (seen !== state) {
    setSeen(state);
    setData(state.values);
    setErrors(state.errors);
    const first = STEPS.findIndex((s) => s.fields.some((f) => state.errors[f]));
    if (first >= 0) setStep(first);
    setFocusTick((t) => t + 1);
    setFormKey((k) => k + 1);
  }

  // Move focus to the new question (not on the very first render).
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    const panel = formRef.current?.querySelector<HTMLElement>(".step-panel:not([hidden])");
    const field = panel?.querySelector<HTMLElement>(
      'input:not([type="radio"]):not([type="checkbox"]):not([type="hidden"]), select',
    );
    (field ?? headingRef.current)?.focus();
  }, [step]);

  // After a failed check, focus the first thing to fix.
  useEffect(() => {
    if (focusTick === 0) return;
    formRef.current
      ?.querySelector<HTMLElement>(
        '.step-panel:not([hidden]) [aria-invalid="true"], .step-panel:not([hidden]) .chips[data-invalid="true"] input',
      )
      ?.focus();
  }, [focusTick]);

  const err = (f: RegisterField) => errors[f];
  const describedBy = (f: RegisterField, hint?: boolean) =>
    [hint ? `${f}-hint` : null, err(f) ? `${f}-error` : null].filter(Boolean).join(" ") || undefined;

  function readForm(): Data {
    const fd = new FormData(formRef.current!);
    return Object.fromEntries(REGISTER_FIELDS.map((f) => [f, String(fd.get(f) ?? "")]));
  }

  /** Check only this step's fields, with the same rules the server uses. */
  function next() {
    const result = validateRegistration(readForm());
    const all = result.ok ? {} : result.errors;
    const mine: Errors = {};
    for (const f of STEPS[step].fields) if (all[f]) mine[f] = all[f];
    if (Object.keys(mine).length > 0) {
      setErrors((e) => ({ ...e, ...mine }));
      setFocusTick((t) => t + 1);
      return;
    }
    setStep((s) => Math.min(s + 1, LAST));
  }

  const current = STEPS[step];
  const group = BLOOD_GROUPS.find((g) => g.value === data.bloodGroup);

  return (
    <div className="flex-1 lg:grid lg:grid-cols-[5fr_7fr]">
      {/* Brand panel: the headline, a donor card that fills in as the person answers, and the promises. */}
      <section className="bg-panel text-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col lg:overflow-y-auto lg:px-14 lg:py-12">
        <div className="px-5 pt-5 sm:px-8 lg:p-0">
          <Brand tone="dark" />
        </div>
        <div className="px-5 pb-5 pt-4 sm:px-8 sm:pb-9 sm:pt-8 lg:flex lg:flex-1 lg:flex-col lg:justify-center lg:gap-9 lg:p-0">
          <h1 className="font-display max-w-[15ch] text-balance text-[1.625rem] font-bold leading-[1.1] tracking-[-0.03em] sm:text-[3rem] lg:text-[3.25rem]">
            Be on the list when Trincomalee needs blood.
          </h1>
          <p className="mt-2 max-w-[40ch] text-[0.9375rem] text-white/80 lg:hidden">
            About two minutes. Only approved coordinators can see your details.
          </p>
          <div className="mt-6 hidden sm:block lg:mt-0">
            <DonorCard data={data} groupLabel={group?.label} className="shadow-[0_24px_48px_-24px_rgb(0_0_0/0.55)]" />
          </div>
        </div>
        <ul className="hidden flex-col gap-3 lg:flex">
          {PROMISES.map((p) => (
            <li key={p} className="flex items-center gap-3 text-[0.9375rem] text-white/85">
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-white/12 text-[#9fe0d6]">
                <CheckIcon size={14} />
              </span>
              {p}
            </li>
          ))}
        </ul>
      </section>

      <main className="px-5 py-5 sm:px-8 sm:py-8 lg:px-12 lg:pb-12 lg:pt-[12vh] 2xl:flex 2xl:items-start 2xl:justify-center 2xl:gap-16">
        <div className="mx-auto w-full max-w-[36rem] 2xl:mx-0">
          <ol aria-label="Registration progress" className="mb-5 grid grid-cols-4 gap-2 sm:mb-8">
            {STEPS.map((s, i) => {
              const done = i < step;
              const here = i === step;
              return (
                <li key={s.label}>
                  <button
                    type="button"
                    disabled={!done}
                    onClick={() => setStep(i)}
                    aria-current={here ? "step" : undefined}
                    aria-label={`Step ${i + 1} of ${STEPS.length}: ${s.label}${done ? ", go back to change it" : ""}`}
                    className="group flex w-full flex-col gap-2 text-left disabled:cursor-default"
                  >
                    <span
                      className={`h-1.5 w-full rounded-full transition-colors duration-300 ${
                        i <= step ? "bg-harbour" : "bg-line"
                      }`}
                    />
                    <span
                      className={`hidden text-[0.8125rem] font-semibold sm:block ${
                        here ? "text-ink" : done ? "text-muted group-hover:text-ink" : "text-line-strong"
                      }`}
                    >
                      {s.label}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>

          <form
            key={formKey}
            ref={formRef}
            action={formAction}
            noValidate
            className="flex flex-col gap-6 sm:gap-8"
            onChange={(e) => {
              const t = e.target as unknown as HTMLInputElement;
              if (!t.name || !(REGISTER_FIELDS as string[]).includes(t.name)) return;
              const value = t.type === "checkbox" ? (t.checked ? "on" : "") : t.value;
              setData((d) => ({ ...d, [t.name]: value }));
              setErrors((er) => {
                const key = t.name as RegisterField;
                if (!er[key]) return er;
                const rest = { ...er };
                delete rest[key];
                return rest;
              });
            }}
            onKeyDown={(e) => {
              // Enter moves to the next question. It only registers from the last screen's button.
              if (e.key === "Enter" && step < LAST && (e.target as HTMLElement).tagName === "INPUT") {
                e.preventDefault();
                next();
              }
            }}
            onSubmit={(e) => {
              if (step < LAST) e.preventDefault();
            }}
          >
            <div aria-live="polite" className="flex flex-col gap-2">
              <p className="text-sm font-semibold text-muted">
                Step {step + 1} of {STEPS.length}
              </p>
              <h2
                ref={headingRef}
                tabIndex={-1}
                className="font-display text-[1.75rem] font-bold leading-tight tracking-[-0.02em] outline-none sm:text-[2rem]"
              >
                {current.title}
              </h2>
              <p className="max-w-[34rem] text-[0.9375rem] text-muted">{current.help}</p>
            </div>

            <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
              <label>
                Company
                <input type="text" name="company" tabIndex={-1} autoComplete="off" />
              </label>
            </div>

            {/* Step 1: blood group */}
            <div hidden={step !== 0} className="step-panel flex flex-col gap-3">
              <fieldset aria-describedby={describedBy("bloodGroup")} className="flex flex-col gap-3">
                <legend className="sr-only">Blood group</legend>
                <div className="chips grid grid-cols-4 gap-2.5" data-invalid={err("bloodGroup") ? "true" : undefined}>
                  {BLOOD_GROUPS.map((g) => (
                    <label key={g.value} className="chip">
                      <input
                        type="radio"
                        name="bloodGroup"
                        value={g.value}
                        defaultChecked={state.values.bloodGroup === g.value}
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
            </div>

            {/* Step 2: name and phone */}
            <div hidden={step !== 1} className="step-panel flex flex-col gap-5">
              <Field id="fullName" label="Full name" error={err("fullName")}>
                <input
                  id="fullName"
                  name="fullName"
                  type="text"
                  autoComplete="name"
                  defaultValue={state.values.fullName}
                  aria-invalid={err("fullName") ? true : undefined}
                  aria-describedby={describedBy("fullName")}
                  className="input"
                />
              </Field>
              <Field id="phone" label="Mobile number" hint="We message you here on WhatsApp or SMS." error={err("phone")}>
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="077 123 4567"
                  defaultValue={state.values.phone}
                  aria-invalid={err("phone") ? true : undefined}
                  aria-describedby={describedBy("phone", true)}
                  className="input"
                />
              </Field>
            </div>

            {/* Step 3: area, birth date, last donation */}
            <div hidden={step !== 2} className="step-panel flex flex-col gap-5">
              <Field id="area" label="Where do you live?" error={err("area")}>
                <select
                  id="area"
                  name="area"
                  required
                  defaultValue={state.values.area ?? ""}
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
              <div className="grid items-start gap-5 sm:grid-cols-2">
                <Field id="dateOfBirth" label="Date of birth" error={err("dateOfBirth")}>
                  <input
                    id="dateOfBirth"
                    name="dateOfBirth"
                    type="date"
                    autoComplete="bday"
                    defaultValue={state.values.dateOfBirth}
                    aria-invalid={err("dateOfBirth") ? true : undefined}
                    aria-describedby={describedBy("dateOfBirth")}
                    className="input"
                  />
                </Field>
                <Field
                  id="lastDonationDate"
                  label="Last time you gave blood"
                  note="optional"
                  hint="Leave this empty if you never have."
                  error={err("lastDonationDate")}
                >
                  <input
                    id="lastDonationDate"
                    name="lastDonationDate"
                    type="date"
                    defaultValue={state.values.lastDonationDate}
                    aria-invalid={err("lastDonationDate") ? true : undefined}
                    aria-describedby={describedBy("lastDonationDate", true)}
                    className="input"
                  />
                </Field>
              </div>
            </div>

            {/* Step 4: review and agree */}
            <div hidden={step !== LAST} className="step-panel flex flex-col gap-6">
              <dl className="facts rounded-xl border border-line bg-surface px-5 py-1">
                <SummaryRow label="Blood group" onChange={() => setStep(0)}>
                  <span className="font-display text-lg font-bold text-blood">{group?.label ?? "Not chosen"}</span>
                </SummaryRow>
                <SummaryRow label="Name" onChange={() => setStep(1)}>
                  {data.fullName?.trim() || "Not entered"}
                </SummaryRow>
                <SummaryRow label="Mobile" onChange={() => setStep(1)}>
                  {phoneText(data.phone)}
                </SummaryRow>
                <SummaryRow label="Area" onChange={() => setStep(2)}>
                  {data.area || "Not chosen"}
                </SummaryRow>
              </dl>

              <div className="flex flex-col gap-5 rounded-xl border border-line bg-surface p-4 sm:p-5">
                <Agreement id="healthDeclared" error={err("healthDeclared")} defaultChecked={state.values.healthDeclared === "on"}>
                  {healthText}
                </Agreement>
                <Agreement id="consent" error={err("consent")} defaultChecked={state.values.consent === "on"}>
                  {consentText}
                </Agreement>
              </div>
            </div>

            <div className="flex flex-col gap-3">
              {state.formError && (
                <p role="alert" className="rounded-xl bg-problem-bg px-4 py-3 text-[0.9375rem] font-semibold text-problem">
                  {state.formError}
                </p>
              )}
              <div className="flex gap-3">
                {step > 0 && (
                  <button key="back" type="button" className="button button-quiet !w-auto px-6" onClick={() => setStep(step - 1)}>
                    Back
                  </button>
                )}
                {step < LAST ? (
                  <button key="continue" type="button" className="button flex-1" onClick={next}>
                    Continue
                  </button>
                ) : (
                  <button key="register" type="submit" className="button flex-1" disabled={pending}>
                    {pending ? "Registering…" : "Register as a donor"}
                  </button>
                )}
              </div>
            </div>
          </form>
        </div>
        <AboutDonating />
      </main>
    </div>
  );
}

/** What people want to know before giving a phone number: can I, and what happens to me afterwards. */
function AboutDonating() {
  return (
    <div className="mx-auto mt-10 flex w-full max-w-[36rem] flex-col gap-6 border-t border-line pt-6 text-[0.9375rem] sm:mt-14 2xl:mx-0 2xl:mt-0 2xl:max-w-[18rem] 2xl:border-l 2xl:border-t-0 2xl:pl-10 2xl:pt-0">
      <div className="grid gap-6 sm:grid-cols-2 2xl:grid-cols-1">
        <section className="flex flex-col gap-2">
          <h2 className="font-display text-[1.0625rem] font-bold tracking-tight">Who can register</h2>
          <ul className="flex list-disc flex-col gap-1 pl-5 text-muted">
            <li>
              Aged {MIN_AGE} to {MAX_AGE}
            </li>
            <li>50&nbsp;kg or more, and in good health</li>
            <li>
              Gave blood before? We wait {COOLDOWN_MONTHS} months before asking again
            </li>
          </ul>
        </section>
        <section className="flex flex-col gap-2">
          <h2 className="font-display text-[1.0625rem] font-bold tracking-tight">What happens next</h2>
          <ol className="flex list-decimal flex-col gap-1 pl-5 text-muted">
            <li>You join the donor list. Nothing else is needed today.</li>
            <li>When your blood group is needed, a coordinator messages you.</li>
            <li>You answer yes or no. Saying no is fine.</li>
          </ol>
        </section>
      </div>
      <p className="text-muted">The hospital does its own health check before you give blood.</p>
      <Link href="/admin" className="link-button w-fit !px-0 font-medium">
        Coordinator sign in
      </Link>
    </div>
  );
}

function SummaryRow({
  label,
  onChange,
  children,
}: {
  label: string;
  onChange: () => void;
  children: React.ReactNode;
}) {
  return (
    <div>
      <dt>{label}</dt>
      <dd className="flex items-baseline gap-3">
        <span>{children}</span>
        <button type="button" className="link-button !min-h-0 font-medium" onClick={onChange} aria-label={`Change ${label.toLowerCase()}`}>
          Change
        </button>
      </dd>
    </div>
  );
}

function phoneText(raw: string | undefined): string {
  if (!raw?.trim()) return "Not entered";
  const normalised = normalizeSriLankanPhone(raw);
  return normalised ? formatPhone(normalised) : raw.trim();
}
