import { test } from "node:test";
import assert from "node:assert/strict";
import { buildWhere, dashboardHref, parseFilters } from "./dashboard";

const today = new Date("2026-12-15T00:00:00.000Z");

test("invalid URL values are dropped, not trusted", () => {
  const f = parseFilters({ group: "ZZ", area: "Colombo", status: "everything", page: "-3", q: "  " });
  assert.deepEqual(f, { group: undefined, area: undefined, status: undefined, q: undefined, page: 1 });
});

test("valid URL values are kept", () => {
  const f = parseFilters({ group: "O_NEG", area: "Kinniya", status: "ready", page: "2", q: " Arun " });
  assert.equal(f.group, "O_NEG");
  assert.equal(f.area, "Kinniya");
  assert.equal(f.status, "ready");
  assert.equal(f.page, 2);
  assert.equal(f.q, "Arun");
});

test("links round-trip and reset to page 1 when filters change", () => {
  assert.equal(dashboardHref({}), "/admin");
  assert.equal(dashboardHref({ group: "A_POS", status: "ready" }), "/admin?group=A_POS&status=ready");
  assert.equal(dashboardHref({ group: "A_POS", page: 3 }), "/admin?group=A_POS&page=3");
});

test("no filters means no conditions", () => {
  assert.deepEqual(buildWhere({ page: 1 }, today), {});
});

test("ready means available AND not in cooldown", () => {
  const w = buildWhere({ page: 1, status: "ready" }, today);
  assert.deepEqual(w, {
    AND: [{ isAvailable: true, OR: [{ eligibleFrom: null }, { eligibleFrom: { lte: today } }] }],
  });
});

test("phone search ignores the leading 0 or +94", () => {
  for (const q of ["0771234567", "+94 77 123 4567", "94771234567"]) {
    const w = buildWhere({ page: 1, q }, today) as { AND: { OR: { phone?: { contains: string } }[] }[] };
    const phone = w.AND[0].OR.find((c) => c.phone)?.phone?.contains;
    assert.equal(phone, "771234567", q);
  }
});

test("short numbers don't search phones", () => {
  const w = buildWhere({ page: 1, q: "07" }, today) as { AND: { OR: unknown[] }[] };
  assert.equal(w.AND[0].OR.length, 1);
});
