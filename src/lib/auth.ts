import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDb } from "./db";
import { SESSION_COOKIE, verifySession } from "./session";

/**
 * The signed-in admin, or null. Checks the database on every request so a removed or
 * disabled admin loses access immediately, even with a valid cookie.
 */
export const getAdmin = cache(async () => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const id = await verifySession(token);
  if (!id) return null;
  const admin = await getDb().coordinator.findUnique({
    where: { id },
    select: { id: true, name: true, email: true, role: true, isActive: true },
  });
  return admin && admin.isActive && admin.role === "ADMIN" ? admin : null;
});

/** Call at the top of every admin page AND every admin Server Action. */
export async function requireAdmin() {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}
