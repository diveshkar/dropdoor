/**
 * Donor eligibility: 4-month cooldown after the last donation.
 *
 * Calendar days are represented as JS Dates at 00:00 UTC (this is what Prisma
 * returns for Postgres DATE columns). "Today" is always the date in
 * Asia/Colombo, never the server's local or UTC date.
 */

export const COOLDOWN_MONTHS = 4;
export const APP_TIME_ZONE = "Asia/Colombo";

/** Today's calendar date in Sri Lanka, as a Date at 00:00 UTC. */
export function todayInColombo(now: Date = new Date()): Date {
  // en-CA formats as YYYY-MM-DD
  const ymd = new Intl.DateTimeFormat("en-CA", {
    timeZone: APP_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
  return new Date(`${ymd}T00:00:00.000Z`);
}

/**
 * Add whole months to a calendar date, clamping to the end of a shorter month
 * (31 Oct + 4 months = 28/29 Feb, not 3 March).
 */
export function addMonthsClamped(date: Date, months: number): Date {
  const y = date.getUTCFullYear();
  const m = date.getUTCMonth();
  const d = date.getUTCDate();

  const target = m + months;
  const targetYear = y + Math.floor(target / 12);
  const targetMonth = ((target % 12) + 12) % 12;
  const lastDay = new Date(Date.UTC(targetYear, targetMonth + 1, 0)).getUTCDate();

  return new Date(Date.UTC(targetYear, targetMonth, Math.min(d, lastDay)));
}

/** First day the donor may donate again. null (never donated) = eligible now. */
export function computeEligibleFrom(lastDonationDate: Date | null): Date | null {
  if (!lastDonationDate) return null;
  return addMonthsClamped(lastDonationDate, COOLDOWN_MONTHS);
}

/** A donor is eligible if they have no cooldown or it ends today or earlier. */
export function isEligible(eligibleFrom: Date | null, today: Date = todayInColombo()): boolean {
  return eligibleFrom === null || eligibleFrom.getTime() <= today.getTime();
}

/** Whole days left in the cooldown (0 if eligible). */
export function daysUntilEligible(eligibleFrom: Date | null, today: Date = todayInColombo()): number {
  if (eligibleFrom === null) return 0;
  const ms = eligibleFrom.getTime() - today.getTime();
  return ms <= 0 ? 0 : Math.ceil(ms / 86_400_000);
}
