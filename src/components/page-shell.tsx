import { Brand } from "./brand";

/**
 * Frame for the small, single-purpose pages (status, reply, removed, sign-in).
 * The same split as the home page: the harbour panel on the left, the one task on the right.
 * On a phone the panel is just the brand bar.
 */
export function PageShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col lg:grid lg:grid-cols-[5fr_7fr]">
      <header className="relative flex flex-col overflow-hidden bg-panel px-5 py-4 text-white lg:sticky lg:top-0 lg:h-screen lg:px-14 lg:py-12">
        <Brand tone="dark" />
        <p className="font-display relative z-10 my-auto hidden max-w-[16ch] text-balance text-[3rem] font-bold leading-[1.06] tracking-[-0.03em] lg:block">
          Blood donors of Trincomalee, ready when a hospital calls.
        </p>
        {/* The bay, as in the logo. */}
        <svg
          aria-hidden="true"
          viewBox="0 0 600 160"
          preserveAspectRatio="none"
          className="absolute inset-x-0 bottom-0 hidden h-40 w-full text-white/10 lg:block"
          fill="currentColor"
        >
          <path d="M0 70C80 20 160 20 250 62S440 120 600 40V160H0Z" />
          <path d="M0 112C90 70 180 72 280 108S470 150 600 96V160H0Z" />
        </svg>
      </header>
      <main className="flex flex-1 justify-center px-5 py-8 sm:items-center sm:py-12">
        <div className="flex h-fit w-full max-w-[34rem] flex-col gap-7 rounded-2xl border border-line bg-surface p-6 sm:p-10">
          {children}
        </div>
      </main>
    </div>
  );
}
