"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { audit } from "@/lib/audit";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { createDonor } from "@/lib/donors";
import { computeEligibleFrom, todayInColombo } from "@/lib/eligibility";
import { REGISTER_FIELDS, type LoginState, type RegisterState, type RegisterValues } from "@/lib/form-state";
import { verifyPassword } from "@/lib/password";
import { tooManyAttempts } from "@/lib/rate-limit";
import { clientIp } from "@/lib/request";
import { SESSION_COOKIE, SESSION_DAYS, signSession } from "@/lib/session";
import { validateRegistration } from "@/lib/validation";

const ADMIN_ENTRY_CONSENT_VERSION = "admin-entry-2026-12-v1";
const FIFTEEN_MINUTES = 15 * 60 * 1000;

export async function signIn(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (tooManyAttempts(`login-ip:${await clientIp()}`, 15, FIFTEEN_MINUTES) || tooManyAttempts(`login:${email}`, 6, FIFTEEN_MINUTES)) {
    return { email, error: "Too many attempts. Wait 15 minutes and try again." };
  }

  const admin = email
    ? await getDb().coordinator.findUnique({
        where: { email },
        select: { id: true, passwordHash: true, role: true, isActive: true },
      })
    : null;

  // Always run the password check, even for unknown emails, so timing doesn't reveal which emails exist.
  const passwordOk = await verifyPassword(password, admin?.passwordHash);
  if (!admin || !passwordOk || !admin.isActive || admin.role !== "ADMIN") {
    await audit(null, "LOGIN_FAILED", { email });
    return { email, error: "That email or password is wrong." };
  }

  const token = await signSession(admin.id);
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
  await audit(admin.id, "LOGIN");
  redirect("/admin");
}

export async function signOut(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/admin/login");
}

/** One click: logs today's donation and starts the 4-month cooldown. Ignored if the donor is already cooling down. */
export async function recordDonation(donorId: string): Promise<void> {
  const admin = await requireAdmin();
  const db = getDb();
  const today = todayInColombo();
  const cooldownUntil = computeEligibleFrom(today)!;

  await db.$transaction(async (tx) => {
    // The WHERE clause is the guard: a double click or a stale page can't record a second donation.
    const updated = await tx.donor.updateMany({
      where: { id: donorId, OR: [{ eligibleFrom: null }, { eligibleFrom: { lte: today } }] },
      data: { lastDonationDate: today, eligibleFrom: cooldownUntil, donationVerified: true },
    });
    if (updated.count === 0) return;
    await tx.donationLog.create({
      data: { donorId, donatedOn: today, cooldownUntil, recordedById: admin.id },
    });
    await tx.auditLog.create({
      data: { coordinatorId: admin.id, action: "RECORD_DONATION", details: { donorId } },
    });
  });

  revalidatePath("/admin");
}

export async function setAvailability(donorId: string, available: boolean): Promise<void> {
  await requireAdmin();
  await getDb().donor.updateMany({ where: { id: donorId }, data: { isAvailable: available } });
  revalidatePath("/admin");
}

export async function addDonor(_prev: RegisterState, formData: FormData): Promise<RegisterState> {
  const admin = await requireAdmin();

  const values: RegisterValues = {};
  for (const f of REGISTER_FIELDS) {
    const v = formData.get(f);
    if (typeof v === "string") values[f] = v;
  }

  const result = validateRegistration(values);
  if (!result.ok) return { errors: result.errors, values };

  try {
    const created = await createDonor(result.data, ADMIN_ENTRY_CONSENT_VERSION);
    if (created.status === "duplicate") {
      return { errors: { phone: "This number is already on the list." }, values };
    }
    await audit(admin.id, "ADD_DONOR", { donorId: created.id });
  } catch (err) {
    console.error("addDonor failed", err);
    return { errors: {}, values, formError: "Couldn't save this donor. Please try again." };
  }

  revalidatePath("/admin");
  redirect("/admin");
}
