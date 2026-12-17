import { computeEligibleFrom, isEligible } from "@/lib/eligibility";
import { formatDate } from "@/lib/format";
import { parseCalendarDate } from "@/lib/validation";
import { DropMark } from "./drop-mark";

/**
 * A donor card that fills in as someone types. It only reflects the form; nothing is saved until it is sent.
 * `voice` is who the empty card talks about: the donor ("you") or someone the admin is entering ("they").
 */
export function DonorCard({
  data,
  groupLabel,
  voice = "you",
  className = "",
}: {
  data: { fullName?: string; area?: string; lastDonationDate?: string };
  groupLabel?: string;
  voice?: "you" | "they";
  className?: string;
}) {
  const name = data.fullName?.trim();
  const area = data.area;
  const you = voice === "you";

  let status = you ? "Your card fills in as you answer." : "The card fills in as you type.";
  if (groupLabel) {
    status = you ? "Ready to be called when your group is needed." : "Ready to be messaged for this blood group.";
    const last = parseCalendarDate(data.lastDonationDate);
    if (last) {
      const from = computeEligibleFrom(last);
      if (from && !isEligible(from)) status = `${you ? "You" : "They"} can donate again from ${formatDate(from)}.`;
    }
  }

  return (
    <div className={`rounded-2xl bg-white p-4 text-ink sm:p-5 ${className}`} aria-hidden="true">
      <div className="flex items-center justify-between text-[0.8125rem] font-semibold text-muted">
        <span className="flex items-center gap-2">
          <DropMark size={16} />
          Donor card
        </span>
        <span>Trincomalee</span>
      </div>
      <div className="mt-3 flex items-center gap-4 sm:mt-4">
        <span
          key={groupLabel ?? "none"}
          className={`pop grid h-14 w-14 shrink-0 place-items-center rounded-xl font-display text-[1.5rem] font-bold tracking-tight sm:h-[4.5rem] sm:w-[4.5rem] sm:rounded-2xl sm:text-[2rem] ${
            groupLabel ? "bg-blood-soft text-blood" : "bg-paper text-line-strong"
          }`}
        >
          {groupLabel ?? "?"}
        </span>
        <div className="flex min-w-0 flex-col">
          <span className={`truncate font-display text-xl font-bold ${name ? "" : "text-line-strong"}`}>
            {name || (you ? "Your name" : "Their name")}
          </span>
          <span className={`truncate text-[0.9375rem] ${area ? "text-muted" : "text-line-strong"}`}>
            {area || (you ? "Your area" : "Their area")}
          </span>
        </div>
      </div>
      <p className="mt-4 hidden border-t border-line pt-3 text-sm font-semibold text-muted sm:block">{status}</p>
    </div>
  );
}
