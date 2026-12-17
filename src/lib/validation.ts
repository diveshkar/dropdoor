import { isBloodGroup } from "./blood-groups";
import { AREAS } from "./areas";
import { todayInColombo } from "./eligibility";
import { normalizeSriLankanPhone } from "./phone";
import type { BloodGroup } from "@/generated/prisma/enums";
import type { RegisterField } from "./form-state";

// Placeholder limits until the National Blood Transfusion Service criteria are confirmed (see PLAN.md).
export const MIN_AGE = 18;
export const MAX_AGE = 60;

export type RegistrationInput = Partial<Record<RegisterField, string>>;

export type ValidRegistration = {
  fullName: string;
  phone: string;
  bloodGroup: BloodGroup;
  area: string;
  dateOfBirth: Date;
  lastDonationDate: Date | null;
};

export type ValidationResult =
  | { ok: true; data: ValidRegistration }
  | { ok: false; errors: Partial<Record<RegisterField, string>> };

/** Parse YYYY-MM-DD into a Date at 00:00 UTC. Returns null for anything that is not a real calendar date. */
export function parseCalendarDate(value: string | undefined): Date | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const d = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== value) return null;
  return d;
}

export function ageOn(dateOfBirth: Date, today: Date): number {
  let age = today.getUTCFullYear() - dateOfBirth.getUTCFullYear();
  const beforeBirthday =
    today.getUTCMonth() < dateOfBirth.getUTCMonth() ||
    (today.getUTCMonth() === dateOfBirth.getUTCMonth() && today.getUTCDate() < dateOfBirth.getUTCDate());
  if (beforeBirthday) age -= 1;
  return age;
}

export function validateRegistration(
  input: RegistrationInput,
  today: Date = todayInColombo(),
  /** Editing someone already on the list: the upper age limit is for new donors only. */
  { existingDonor = false }: { existingDonor?: boolean } = {},
): ValidationResult {
  const errors: Partial<Record<RegisterField, string>> = {};

  const fullName = (input.fullName ?? "").trim().replace(/\s+/g, " ");
  if (fullName.length < 2) errors.fullName = "Enter your full name.";
  else if (fullName.length > 80) errors.fullName = "That name is too long. Use up to 80 characters.";

  const phone = normalizeSriLankanPhone(input.phone ?? "");
  if (!phone) errors.phone = "Enter a Sri Lankan mobile number, like 077 123 4567.";

  const bloodGroup = input.bloodGroup ?? "";
  if (!isBloodGroup(bloodGroup)) errors.bloodGroup = "Choose your blood group.";

  const area = input.area ?? "";
  if (!(AREAS as readonly string[]).includes(area)) errors.area = "Choose where you live.";

  let dateOfBirth: Date | null = null;
  if (!input.dateOfBirth) {
    errors.dateOfBirth = "Enter your date of birth.";
  } else {
    dateOfBirth = parseCalendarDate(input.dateOfBirth);
    if (!dateOfBirth) {
      errors.dateOfBirth = "Enter a real date, like 14 March 1995.";
    } else {
      const age = ageOn(dateOfBirth, today);
      if (age < MIN_AGE) errors.dateOfBirth = `You need to be at least ${MIN_AGE} to donate.`;
      else if (age > MAX_AGE && !existingDonor) errors.dateOfBirth = `New donors need to be ${MAX_AGE} or younger.`;
    }
  }

  let lastDonationDate: Date | null = null;
  if (input.lastDonationDate) {
    lastDonationDate = parseCalendarDate(input.lastDonationDate);
    if (!lastDonationDate) errors.lastDonationDate = "Enter a real date, or leave this empty.";
    else if (lastDonationDate.getTime() > today.getTime()) errors.lastDonationDate = "That date is in the future.";
    else if (dateOfBirth && lastDonationDate.getTime() < dateOfBirth.getTime())
      errors.lastDonationDate = "That date is before your date of birth.";
  }

  if (input.healthDeclared !== "on") errors.healthDeclared = "Please confirm this to register.";
  if (input.consent !== "on") errors.consent = "Please agree so we can keep your details.";

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  return {
    ok: true,
    data: {
      fullName,
      phone: phone!,
      bloodGroup: bloodGroup as BloodGroup,
      area,
      dateOfBirth: dateOfBirth!,
      lastDonationDate,
    },
  };
}
