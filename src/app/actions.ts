"use server";

import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { createDonor } from "@/lib/donors";
import { REGISTER_FIELDS, type RegisterState, type RegisterValues } from "@/lib/form-state";
import { tooManyAttempts } from "@/lib/rate-limit";
import { clientIp } from "@/lib/request";
import { validateRegistration } from "@/lib/validation";

/** Bump when the consent wording on the public form changes. */
const CONSENT_VERSION = "2026-12-v1";

export async function registerDonor(_prev: RegisterState, formData: FormData): Promise<RegisterState> {
  const values: RegisterValues = {};
  for (const f of REGISTER_FIELDS) {
    const v = formData.get(f);
    if (typeof v === "string") values[f] = v;
  }

  // Hidden field real people never see; bots tend to fill it in.
  if (formData.get("company")) return { errors: {}, values };

  const result = validateRegistration(values);
  if (!result.ok) return { errors: result.errors, values };

  // Only complete forms count, so fixing a typo never locks anyone out. The limit is generous because many
  // people can share one address: a camp Wi-Fi, or a mobile network.
  if (tooManyAttempts(`register:${await clientIp()}`, 30)) {
    return { errors: {}, values, formError: "Too many registrations from this connection. Please try again in an hour." };
  }

  let manageToken: string;
  try {
    const created = await createDonor(result.data, CONSENT_VERSION);
    if (created.status === "duplicate") {
      return { errors: { phone: "This number is already registered. Thank you for being on the list." }, values };
    }
    manageToken = created.manageToken;
  } catch (err) {
    console.error("registerDonor failed", err);
    return {
      errors: {},
      values,
      formError: "We couldn't save your registration. Please try again in a moment.",
    };
  }

  redirect(`/me/${manageToken}`);
}

export async function removeDonor(token: string): Promise<void> {
  if (token.length >= 20) {
    // Deleting the donor also deletes their donation and outreach history.
    await getDb().donor.deleteMany({ where: { manageToken: token } });
  }
  redirect("/removed");
}
