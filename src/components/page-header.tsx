import Link from "next/link";
import { ArrowLeftIcon } from "./icons";

/**
 * The top of every admin page, always in the same place: optional back link, title and one line of
 * context on the left, the page's main actions on the right.
 */
export function PageHeader({
  title,
  description,
  actions,
  back,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  back?: { href: string; label: string };
}) {
  return (
    <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
      <div className="flex min-w-0 flex-col gap-1.5">
        {back && (
          <Link
            href={back.href}
            className="mb-1 inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink"
          >
            <ArrowLeftIcon size={16} />
            {back.label}
          </Link>
        )}
        <h1 className="font-display text-[1.75rem] font-bold leading-tight tracking-[-0.02em] sm:text-[2rem]">
          {title}
        </h1>
        {description && <p className="text-[0.9375rem] text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
    </header>
  );
}
