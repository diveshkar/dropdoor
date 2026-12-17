import { getDb } from "@/lib/db";

/** Liveness + database check. Reveals no connection details. */
export async function GET() {
  if (!process.env.DATABASE_URL) {
    return Response.json({ ok: false, database: "not_configured" }, { status: 503 });
  }
  try {
    await getDb().$queryRaw`SELECT 1`;
    return Response.json({ ok: true, database: "up" });
  } catch {
    return Response.json({ ok: false, database: "unreachable" }, { status: 503 });
  }
}
