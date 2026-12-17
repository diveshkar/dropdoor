"use server";

import { revalidatePath } from "next/cache";
import { getDb } from "@/lib/db";

/** A donor answers from their private reply link. They may change their answer while the request is open. */
export async function respond(token: string, answer: "ACCEPTED" | "DECLINED"): Promise<void> {
  // Server Actions can be called with anything, so check the answer as well as the token.
  if (token.length < 20 || (answer !== "ACCEPTED" && answer !== "DECLINED")) return;
  const db = getDb();

  const log = await db.outreachLog.findUnique({
    where: { responseToken: token },
    select: { id: true, requestId: true, request: { select: { status: true } } },
  });
  if (!log || log.request.status !== "OPEN") return;

  await db.outreachLog.update({
    where: { id: log.id },
    data: { responseStatus: answer, respondedAt: new Date() },
  });

  revalidatePath(`/r/${token}`);
  revalidatePath(`/admin/requests/${log.requestId}`);
}
