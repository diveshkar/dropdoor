"use server";

import { randomBytes } from "node:crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { audit } from "@/lib/audit";
import { requireAdmin } from "@/lib/auth";
import { BLOOD_GROUPS } from "@/lib/blood-groups";
import { getDb } from "@/lib/db";
import { isEligible, todayInColombo } from "@/lib/eligibility";
import { buildMessage, whatsappUrl } from "@/lib/outreach";
import { siteOrigin } from "@/lib/request";
import { contactCutoff, REQUEST_FIELDS, validateRequest, type RequestFormState, type RequestValues } from "@/lib/requests";

export async function createRequest(_prev: RequestFormState, formData: FormData): Promise<RequestFormState> {
  const admin = await requireAdmin();

  const values: RequestValues = {};
  for (const f of REQUEST_FIELDS) {
    const v = formData.get(f);
    if (typeof v === "string") values[f] = v;
  }

  const result = validateRequest(values);
  if (!result.ok) return { errors: result.errors, values };

  let id: string;
  try {
    const created = await getDb().bloodRequest.create({
      data: { ...result.data, createdById: admin.id },
      select: { id: true },
    });
    id = created.id;
    await audit(admin.id, "CREATE_REQUEST", { requestId: id, group: result.data.bloodGroup });
  } catch (err) {
    console.error("createRequest failed", err);
    return { errors: {}, values, formError: "Couldn't save this request. Please try again." };
  }

  revalidatePath("/admin/requests");
  redirect(`/admin/requests/${id}`);
}

export async function setRequestStatus(requestId: string, status: "OPEN" | "FULFILLED" | "CANCELLED"): Promise<void> {
  const admin = await requireAdmin();
  await getDb().bloodRequest.updateMany({ where: { id: requestId }, data: { status } });
  await audit(admin.id, "SET_REQUEST_STATUS", { requestId, status });
  revalidatePath("/admin/requests");
  revalidatePath(`/admin/requests/${requestId}`);
}

export type ContactResult = { ok: true; url: string } | { ok: false; error: string };

/**
 * "Send on WhatsApp". Logs the contact first, then returns the WhatsApp link with the message ready.
 * Asking again for the same donor reuses the logged contact, so nobody is logged twice for one request.
 */
export async function contactDonor(requestId: string, donorId: string): Promise<ContactResult> {
  const admin = await requireAdmin();
  const db = getDb();

  const request = await db.bloodRequest.findUnique({ where: { id: requestId } });
  if (!request || request.status !== "OPEN") return { ok: false, error: "This request is no longer open." };

  const donor = await db.donor.findUnique({
    where: { id: donorId },
    select: { id: true, fullName: true, phone: true, bloodGroup: true, eligibleFrom: true, isAvailable: true, withdrawnAt: true },
  });
  if (!donor || donor.withdrawnAt || donor.bloodGroup !== request.bloodGroup) {
    return { ok: false, error: "This donor can no longer be messaged." };
  }

  let log = await db.outreachLog.findUnique({
    where: { requestId_donorId: { requestId, donorId } },
    select: { responseToken: true },
  });

  if (!log) {
    // First contact for this request: the donor must still be ready, and not messaged lately for something else.
    const ready = donor.isAvailable && isEligible(donor.eligibleFrom, todayInColombo());
    const recently = await db.outreachLog.count({ where: { donorId, sentAt: { gte: contactCutoff() } } });
    if (!ready || recently > 0) return { ok: false, error: "This donor is no longer ready to be messaged." };

    try {
      log = await db.outreachLog.create({
        data: { requestId, donorId, channel: "WHATSAPP", responseToken: randomBytes(24).toString("hex") },
        select: { responseToken: true },
      });
      await audit(admin.id, "CONTACT_DONOR", { requestId, donorId });
    } catch (err) {
      // Double click: the other call won the race. Use its contact.
      if ((err as { code?: string }).code !== "P2002") throw err;
      log = await db.outreachLog.findUnique({
        where: { requestId_donorId: { requestId, donorId } },
        select: { responseToken: true },
      });
      if (!log) return { ok: false, error: "Couldn't log this contact. Please try again." };
    }
  }

  const text = buildMessage({
    firstName: donor.fullName.split(" ")[0],
    groupLabel: BLOOD_GROUPS.find((g) => g.value === request.bloodGroup)?.label ?? "",
    units: request.unitsNeeded,
    location: request.hospitalOrLocation,
    urgency: request.urgency,
    neededBy: request.neededBy,
    link: `${await siteOrigin()}/r/${log.responseToken}`,
  });
  return { ok: true, url: whatsappUrl(donor.phone, text) };
}
