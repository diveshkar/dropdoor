import { Suspense } from "react";
import { signOut } from "@/app/admin/actions";
import { requireAdmin } from "@/lib/auth";
import { AdminNav, NavLinks } from "./admin-nav";
import { Brand } from "./brand";
import { LogOutIcon } from "./icons";

/**
 * Frame for signed-in admin pages: a sidebar on desktop, a top bar with tabs on phones.
 * The frame is static; each page puts its data inside its own Suspense.
 */
export function AdminShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex-1 lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
      <aside className="bg-panel text-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col lg:px-5 lg:py-10">
        <div className="flex items-center justify-between gap-4 px-5 pb-1 pt-4 lg:px-3.5 lg:pb-0 lg:pt-0">
          <Brand tone="dark" href="/admin" />
          <form action={signOut} className="lg:hidden">
            <button
              type="submit"
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/25 px-3.5 text-sm font-semibold text-white hover:bg-white/10"
            >
              <LogOutIcon size={18} />
              Sign out
            </button>
          </form>
        </div>
        <div className="px-3 pb-3 pt-3 lg:mt-12 lg:flex-1 lg:p-0">
          <Suspense fallback={<NavLinks pathname="" />}>
            <AdminNav />
          </Suspense>
        </div>
        <form action={signOut} className="hidden lg:block">
          <button
            type="submit"
            className="flex h-11 w-full items-center gap-3 rounded-lg px-3.5 text-[0.9375rem] font-semibold text-white/75 transition-colors hover:bg-white/10 hover:text-white"
          >
            <span className="grid w-[30px] place-items-center">
              <LogOutIcon size={20} />
            </span>
            Sign out
          </button>
        </form>
      </aside>
      <main className="min-w-0 px-5 py-8 sm:px-8 lg:px-12 lg:py-10">
        <div className="w-full max-w-[96rem]">{children}</div>
      </main>
    </div>
  );
}

/** Wrap admin page content in this (inside Suspense): it sends signed-out visitors to the login page. */
export async function AdminGate({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return <>{children}</>;
}
