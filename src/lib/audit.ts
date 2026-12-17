import { getDb } from "./db";

type Details = Record<string, string | number | boolean | null>;

/** Append-only record of who did what. Actions include LOGIN, VIEW_DONOR_LIST, ADD_DONOR, EDIT_DONOR, DELETE_DONORS, RECORD_DONATION. */
export async function audit(coordinatorId: string | null, action: string, details?: Details): Promise<void> {
  try {
    await getDb().auditLog.create({ data: { coordinatorId, action, details: details ?? undefined } });
  } catch (err) {
    // Never let a logging problem block the admin's real work, but don't hide it either.
    console.error("audit log write failed", err);
  }
}
