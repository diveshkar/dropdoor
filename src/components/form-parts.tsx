import type { RegisterField } from "@/lib/form-state";

/** A titled group of fields, separated from the next by a hairline. */
export function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-5">
      <h3 className="font-display border-b border-line pb-3 text-[1.0625rem] font-bold tracking-tight">{title}</h3>
      {children}
    </section>
  );
}

/** Label, control, then a hint or an error underneath. */
export function Field({
  id,
  label,
  note,
  hint,
  error,
  children,
}: {
  id: RegisterField;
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

/** A checkbox with a sentence next to it. */
export function Agreement({
  id,
  error,
  defaultChecked,
  children,
}: {
  id: RegisterField;
  error?: string;
  defaultChecked: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="flex cursor-pointer items-start gap-3 text-[0.9375rem] leading-normal">
        <input
          id={id}
          name={id}
          type="checkbox"
          defaultChecked={defaultChecked}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className="check"
        />
        <span>{children}</span>
      </label>
      {error && (
        <p id={`${id}-error`} className="error pl-[2.125rem]">
          {error}
        </p>
      )}
    </div>
  );
}
