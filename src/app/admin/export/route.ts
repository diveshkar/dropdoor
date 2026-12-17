import { NextResponse, type NextRequest } from "next/server";
import { audit } from "@/lib/audit";
import { getAdmin } from "@/lib/auth";
import { BLOOD_GROUPS } from "@/lib/blood-groups";
import { toCsv } from "@/lib/csv";
import { buildWhere, parseFilters } from "@/lib/dashboard";
import { getDb } from "@/lib/db";
import { isEligible, todayInColombo } from "@/lib/eligibility";

const MAX_ROWS = 20000;
const iso = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : "");

/**
 * Donor list as a CSV, admin only, for the filters currently on the dashboard.
 * Left out on purpose: date of birth, the private manage link, consent details.
 * Every download is written to the audit log.
 */
export async function GET(req: NextRequest) {
  const admin = await getAdmin();
  if (!admin) return NextResponse.redirect(new URL("/admin/login", req.url), 303);

  const filters = parseFilters(Object.fromEntries(req.nextUrl.searchParams));
  const today = todayInColombo();

  const donors = await getDb().donor.findMany({
    where: buildWhere(filters, today),
    orderBy: [{ bloodGroup: "asc" }, { fullName: "asc" }],
    take: MAX_ROWS,
    select: {
      fullName: true,
      phone: true,
      bloodGroup: true,
      isAvailable: true,
      lastDonationDate: true,
      eligibleFrom: true,
      createdAt: true,
      area: { select: { name: true } },
    },
  });

  const rows = donors.map((d) => {
    const ready = d.isAvailable && isEligible(d.eligibleFrom, today);
    const status = !d.isAvailable ? "Unavailable" : ready ? "Ready now" : "Waiting";
    const group = BLOOD_GROUPS.find((g) => g.value === d.bloodGroup)?.label.replace("−", "-") ?? "";
    return [
      d.fullName,
      // Digits with the country code, no "+": opens in Excel as a plain number and matches the WhatsApp format.
      d.phone.replace(/\D/g, ""),
      group,
      d.area.name,
      status,
      iso(d.lastDonationDate),
      iso(d.eligibleFrom),
      iso(d.createdAt),
    ];
  });

  await audit(admin.id, "EXPORT_CSV", {
    rows: rows.length,
    group: filters.group ?? null,
    area: filters.area ?? null,
    status: filters.status ?? null,
    searched: Boolean(filters.q),
  });

  const csv = toCsv(
    ["Name", "Phone (94...)", "Blood group", "Area", "Status", "Last donation", "Ready from", "Registered on"],
    rows,
  );
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="donors-${iso(today)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
