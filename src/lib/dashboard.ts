import type { BloodGroup } from "@/generated/prisma/enums";
import type { Prisma } from "@/generated/prisma/client";
import { AREAS } from "./areas";
import { isBloodGroup } from "./blood-groups";

export const PAGE_SIZE = 50;

export const STATUSES = ["ready", "cooling", "unavailable"] as const;
export type Status = (typeof STATUSES)[number];

export type DashboardFilters = {
  group?: BloodGroup;
  area?: string;
  status?: Status;
  q?: string;
  page: number;
};

type RawParams = Record<string, string | string[] | undefined>;

function first(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v) ?? "";
}

/** Turn the URL into filters, quietly dropping anything that isn't valid. */
export function parseFilters(sp: RawParams): DashboardFilters {
  const group = first(sp.group);
  const area = first(sp.area);
  const status = first(sp.status);
  const q = first(sp.q).trim().slice(0, 60);
  const page = Number.parseInt(first(sp.page), 10);

  return {
    group: isBloodGroup(group) ? group : undefined,
    area: (AREAS as readonly string[]).includes(area) ? area : undefined,
    status: (STATUSES as readonly string[]).includes(status) ? (status as Status) : undefined,
    q: q || undefined,
    page: Number.isFinite(page) && page > 0 ? page : 1,
  };
}

/** Link to the dashboard with these filters. Changing any filter goes back to page 1. */
export function dashboardHref(filters: Omit<DashboardFilters, "page"> & { page?: number }): string {
  const p = new URLSearchParams();
  if (filters.group) p.set("group", filters.group);
  if (filters.area) p.set("area", filters.area);
  if (filters.status) p.set("status", filters.status);
  if (filters.q) p.set("q", filters.q);
  if (filters.page && filters.page > 1) p.set("page", String(filters.page));
  const qs = p.toString();
  return qs ? `/admin?${qs}` : "/admin";
}

export function readyWhere(today: Date): Prisma.DonorWhereInput {
  return { isAvailable: true, OR: [{ eligibleFrom: null }, { eligibleFrom: { lte: today } }] };
}

export function buildWhere(f: DashboardFilters, today: Date): Prisma.DonorWhereInput {
  const and: Prisma.DonorWhereInput[] = [];

  if (f.group) and.push({ bloodGroup: f.group });
  if (f.area) and.push({ area: { name: f.area } });
  if (f.status === "ready") and.push(readyWhere(today));
  if (f.status === "cooling") and.push({ eligibleFrom: { gt: today } });
  if (f.status === "unavailable") and.push({ isAvailable: false });

  if (f.q) {
    const digits = f.q.replace(/\D/g, "");
    const or: Prisma.DonorWhereInput[] = [{ fullName: { contains: f.q, mode: "insensitive" } }];
    // "077 123", "0771234567" and "+94771234567" should all find the same donor.
    if (digits.length >= 3) or.push({ phone: { contains: digits.replace(/^(94|0)/, "") } });
    and.push({ OR: or });
  }

  return and.length ? { AND: and } : {};
}
