import type { Prisma } from "@/generated/prisma/client";
import type { BloodGroup, Urgency } from "@/generated/prisma/enums";
import { isBloodGroup } from "./blood-groups";
import { readyWhere } from "./dashboard";

/** A donor messaged for any request in the last N days is hidden from new matches, to avoid donor fatigue. */
export const CONTACT_COOLDOWN_DAYS = 3;
export const MAX_MATCHES_SHOWN = 50;

export const URGENCIES: { value: Urgency; label: string }[] = [
  { value: "NORMAL", label: "Normal" },
  { value: "URGENT", label: "Urgent" },
  { value: "CRITICAL", label: "Critical" },
];

export type RequestField =
  | "bloodGroup"
  | "unitsNeeded"
  | "hospitalOrLocation"
  | "urgency"
  | "neededBy"
  | "contactName"
  | "contactPhone";

export type RequestValues = Partial<Record<RequestField, string>>;

export type RequestFormState = {
  errors: Partial<Record<RequestField, string>>;
  formError?: string;
  values: RequestValues;
};

export const REQUEST_FIELDS: RequestField[] = [
  "bloodGroup",
  "unitsNeeded",
  "hospitalOrLocation",
  "urgency",
  "neededBy",
  "contactName",
  "contactPhone",
];

export const initialRequestState: RequestFormState = { errors: {}, values: {} };

export type ValidRequest = {
  bloodGroup: BloodGroup;
  unitsNeeded: number;
  hospitalOrLocation: string;
  urgency: Urgency;
  neededBy: Date | null;
  contactName: string | null;
  contactPhone: string | null;
};

export type RequestValidation =
  | { ok: true; data: ValidRequest }
  | { ok: false; errors: Partial<Record<RequestField, string>> };

/** "2026-12-15T18:30" typed in Sri Lanka time -> the real moment in time. Sri Lanka is UTC+5:30 all year. */
export function colomboLocalToDate(value: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value);
  if (!m) return null;
  const [y, mo, d, h, mi] = m.slice(1).map(Number);
  const ms = Date.UTC(y, mo - 1, d, h, mi) - (5 * 60 + 30) * 60 * 1000;
  const date = new Date(ms);
  // Reject things like 31 February that JS would silently roll over.
  const back = new Date(ms + (5 * 60 + 30) * 60 * 1000);
  if (back.getUTCFullYear() !== y || back.getUTCMonth() !== mo - 1 || back.getUTCDate() !== d) return null;
  return date;
}

export function validateRequest(input: RequestValues, now: Date = new Date()): RequestValidation {
  const errors: Partial<Record<RequestField, string>> = {};

  const bloodGroup = input.bloodGroup ?? "";
  if (!isBloodGroup(bloodGroup)) errors.bloodGroup = "Choose the blood group that is needed.";

  const units = Number(input.unitsNeeded);
  if (!input.unitsNeeded?.trim() || !Number.isInteger(units) || units < 1 || units > 20) {
    errors.unitsNeeded = "Enter a whole number from 1 to 20.";
  }

  const location = (input.hospitalOrLocation ?? "").trim().replace(/\s+/g, " ");
  if (location.length < 2) errors.hospitalOrLocation = "Enter the hospital or place where blood is needed.";
  else if (location.length > 120) errors.hospitalOrLocation = "That is too long. Use up to 120 characters.";

  const urgency = input.urgency ?? "";
  if (!URGENCIES.some((u) => u.value === urgency)) errors.urgency = "Choose how urgent this is.";

  let neededBy: Date | null = null;
  if (input.neededBy?.trim()) {
    neededBy = colomboLocalToDate(input.neededBy.trim());
    if (!neededBy) errors.neededBy = "Enter a real date and time.";
    else if (neededBy.getTime() < now.getTime() - 5 * 60 * 1000) errors.neededBy = "That time has already passed.";
  }

  const contactName = (input.contactName ?? "").trim().replace(/\s+/g, " ");
  if (contactName.length > 80) errors.contactName = "That name is too long.";

  const contactPhone = (input.contactPhone ?? "").trim();
  if (contactPhone) {
    const digits = contactPhone.replace(/\D/g, "");
    if (!/^[\d\s+\-()]+$/.test(contactPhone) || digits.length < 9 || digits.length > 12) {
      errors.contactPhone = "Enter a phone number donors can call, like 026 222 2261.";
    }
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  return {
    ok: true,
    data: {
      bloodGroup: bloodGroup as BloodGroup,
      unitsNeeded: units,
      hospitalOrLocation: location,
      urgency: urgency as Urgency,
      neededBy,
      contactName: contactName || null,
      contactPhone: contactPhone || null,
    },
  };
}

/** Donors to message for a request: same blood group, ready now, not yet messaged for it, not messaged recently. */
export function matchingDonorsWhere(
  requestId: string,
  group: BloodGroup,
  today: Date,
  since: Date,
): Prisma.DonorWhereInput {
  return {
    AND: [
      { bloodGroup: group },
      readyWhere(today),
      { outreach: { none: { OR: [{ requestId }, { sentAt: { gte: since } }] } } },
    ],
  };
}

/** Ready donors of this group who are hidden only because they were messaged recently for something else. */
export function recentlyContactedWhere(
  requestId: string,
  group: BloodGroup,
  today: Date,
  since: Date,
): Prisma.DonorWhereInput {
  return {
    AND: [
      { bloodGroup: group },
      readyWhere(today),
      { outreach: { none: { requestId } } },
      { outreach: { some: { sentAt: { gte: since } } } },
    ],
  };
}

export function contactCutoff(now: Date = new Date()): Date {
  return new Date(now.getTime() - CONTACT_COOLDOWN_DAYS * 24 * 60 * 60 * 1000);
}
