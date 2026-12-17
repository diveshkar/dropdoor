"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ClipboardIcon, UsersIcon } from "./icons";

const ITEMS = [
  { href: "/admin", label: "Donors", Icon: UsersIcon, active: (p: string) => p === "/admin" || p.startsWith("/admin/donors") },
  { href: "/admin/requests", label: "Requests", Icon: ClipboardIcon, active: (p: string) => p.startsWith("/admin/requests") },
];

/** Main navigation. A row of tabs on phones, a vertical list in the sidebar on desktop. */
export function AdminNav() {
  return <NavLinks pathname={usePathname()} />;
}

/** The links themselves. Also shown without a highlight while the current address is still loading. */
export function NavLinks({ pathname }: { pathname: string }) {
  return (
    <nav aria-label="Admin" className="flex gap-1 lg:flex-col">
      {ITEMS.map(({ href, label, Icon, active }) => {
        const current = active(pathname);
        return (
          <Link
            key={href}
            href={href}
            aria-current={current ? "page" : undefined}
            className={`flex h-11 items-center gap-3 rounded-lg px-3.5 text-[0.9375rem] font-semibold transition-colors ${
              current ? "bg-white/15 text-white" : "text-white/75 hover:bg-white/10 hover:text-white"
            }`}
          >
            <span className="grid w-5 place-items-center lg:w-[30px]">
              <Icon size={20} />
            </span>
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
