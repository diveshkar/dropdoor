import type { Urgency } from "@/generated/prisma/enums";
import { APP_TIME_ZONE } from "./eligibility";

/** "15 Dec, 6:30 pm" in Sri Lanka time. */
export function formatDateTime(date: Date): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: APP_TIME_ZONE,
  }).format(date);
}

export type MessageInput = {
  firstName: string;
  groupLabel: string;
  units: number;
  location: string;
  urgency: Urgency;
  neededBy: Date | null;
  link: string;
};

/** The WhatsApp text. Short on purpose: it is read on a lock screen. */
export function buildMessage(m: MessageInput): string {
  const prefix = m.urgency === "CRITICAL" ? "CRITICAL: " : m.urgency === "URGENT" ? "URGENT: " : "";
  const units = m.units === 1 ? "1 unit" : `${m.units} units`;
  const when = m.neededBy ? ` by ${formatDateTime(m.neededBy)}` : "";
  return [
    `Hello ${m.firstName}, this is Trincomalee Blood Donors.`,
    `${prefix}${units} of ${m.groupLabel} blood needed at ${m.location}${when}.`,
    `Can you donate? Please answer here: ${m.link}`,
    `Thank you.`,
  ].join("\n");
}

/** WhatsApp click-to-chat link. The number must be digits only, with the country code and no +. */
export function whatsappUrl(phoneE164: string, text: string): string {
  return `https://wa.me/${phoneE164.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`;
}
