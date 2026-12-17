import Link from "next/link";
import { DropMark } from "./drop-mark";

/** Logo lockup: the drop, then the name on two lines so it fits a narrow sidebar as well as a top bar. */
export function Brand({ tone = "light", href = "/" }: { tone?: "light" | "dark"; href?: string }) {
  const dark = tone === "dark";
  return (
    <Link href={href} className="inline-flex items-center gap-3 rounded-lg">
      <DropMark size={30} className={dark ? "text-[#ff6b7e]" : "text-blood"} />
      <span className="flex flex-col leading-tight">
        <span className={`font-display text-[1.0625rem] font-bold tracking-tight ${dark ? "text-white" : "text-ink"}`}>
          Trincomalee
        </span>
        <span className={`text-[0.8125rem] font-medium ${dark ? "text-white/70" : "text-muted"}`}>Blood Donors</span>
      </span>
    </Link>
  );
}
