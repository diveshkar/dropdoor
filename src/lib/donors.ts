import { randomBytes } from "node:crypto";
import { getDb } from "./db";
import { computeEligibleFrom } from "./eligibility";
import type { ValidRegistration } from "./validation";

export type CreateDonorResult = { status: "created"; id: string; manageToken: string } | { status: "duplicate" };

/** Single place that writes a new donor, so the public form and the admin form behave identically. */
export async function createDonor(data: ValidRegistration, consentVersion: string): Promise<CreateDonorResult> {
  const db = getDb();

  const existing = await db.donor.findUnique({ where: { phone: data.phone }, select: { id: true } });
  if (existing) return { status: "duplicate" };

  const area = await db.area.findUnique({ where: { name: data.area }, select: { id: true } });
  if (!area) throw new Error(`Area not found: ${data.area}. Has the database been seeded?`);

  const manageToken = randomBytes(24).toString("hex");
  const now = new Date();
  try {
    const donor = await db.donor.create({
      select: { id: true },
      data: {
        fullName: data.fullName,
        phone: data.phone,
        bloodGroup: data.bloodGroup,
        areaId: area.id,
        dateOfBirth: data.dateOfBirth,
        lastDonationDate: data.lastDonationDate,
        eligibleFrom: computeEligibleFrom(data.lastDonationDate),
        consentGivenAt: now,
        consentVersion,
        healthDeclaredAt: now,
        manageToken,
      },
    });
    return { status: "created", id: donor.id, manageToken };
  } catch (err) {
    // Two people submitting the same number at the same moment.
    if ((err as { code?: string }).code === "P2002") return { status: "duplicate" };
    throw err;
  }
}
