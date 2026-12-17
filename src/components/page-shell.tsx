import { Brand } from "./brand";

/**
 * Frame for the small, single-purpose pages (status, reply, removed, sign-in):
 * the brand bar on top, then one centred card. Text inside stays left-aligned.
 */
export function PageShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col">
      <header className="bg-panel">
        <div className="mx-auto flex h-[4.5rem] w-full max-w-[32rem] items-center px-5 sm:px-0">
          <Brand tone="dark" />
        </div>
      </header>
      <main className="flex flex-1 justify-center px-5 py-8 sm:items-center sm:py-12">
        <div className="flex h-fit w-full max-w-[32rem] flex-col gap-7 rounded-2xl border border-line bg-surface p-6 sm:p-9">
          {children}
        </div>
      </main>
    </div>
  );
}
