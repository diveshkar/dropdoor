import Link from "next/link";
import { Suspense } from "react";
import { signOut } from "@/app/admin/actions";
import { requireAdmin } from "@/lib/auth";
import { AdminNav, NavLinks } from "./admin-nav";
import { Brand } from "./brand";
import { LogOutIcon, PlusIcon } from "./icons";

/**
 * Frame for signed-in admin pages: one bar across the top, so every page gets the full width of the screen.
 * The frame is static; each page puts its data inside its own Suspense.
 */
export function AdminShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col">
      <header className="bg-panel text-white lg:sticky lg:top-0 lg:z-30">
        <div className="mx-auto flex w-full max-w-[120rem] flex-wrap items-center gap-x-10 gap-y-2 px-4 py-3 sm:px-6 lg:h-[4.5rem] lg:flex-nowrap lg:px-8 lg:py-0">
          <Brand tone="dark" href="/admin" />
          <div className="order-last w-full lg:order-none lg:w-auto">
            <Suspense fallback={<NavLinks pathname="" />}>
              <AdminNav />
            </Suspense>
          </div>
          <div className="ml-auto flex items-center gap-2">
            {/* The one thing that can't wait, reachable from every page. */}
            <Link
              href="/admin/requests/new"
              className="hidden h-10 items-center gap-2 rounded-lg bg-white px-4 text-sm font-semibold text-panel hover:bg-white/90 sm:inline-flex"
            >
              <PlusIcon size={18} />
              New blood request
            </Link>
            <form action={signOut}>
              <button
                type="submit"
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/25 px-3.5 text-sm font-semibold text-white hover:bg-white/10"
              >
                <LogOutIcon size={18} />
                Sign out
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full min-w-0 max-w-[120rem] px-4 py-5 sm:px-6 lg:px-8 lg:py-7">{children}</main>
    </div>
  );
}

/** Wrap admin page content in this (inside Suspense): it sends signed-out visitors to the login page. */
export async function AdminGate({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return <>{children}</>;
}
