"use client";

import { useRouter } from "next/navigation";
import { useActionState } from "react";
import { signIn } from "@/app/admin/actions";

/** A fresh form on every new visit, so a typed password is never left behind after signing out. */
export function LoginForm() {
  const { bfcacheId } = useRouter();
  return <Fields key={bfcacheId} />;
}

function Fields() {
  const [state, formAction, pending] = useActionState(signIn, {});

  return (
    <form action={formAction} className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <label htmlFor="email" className="label">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          defaultValue={state.email}
          required
          className="input"
        />
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor="password" className="label">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          aria-invalid={state.error ? true : undefined}
          aria-describedby={state.error ? "login-error" : undefined}
          className="input"
        />
        {state.error && (
          <p id="login-error" role="alert" className="error">
            {state.error}
          </p>
        )}
      </div>
      <button type="submit" className="button" disabled={pending}>
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
