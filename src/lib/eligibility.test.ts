import { test } from "node:test";
import assert from "node:assert/strict";
import {
  addMonthsClamped,
  computeEligibleFrom,
  daysUntilEligible,
  isEligible,
  todayInColombo,
} from "./eligibility";

const d = (s: string) => new Date(`${s}T00:00:00.000Z`);
const iso = (x: Date | null) => (x ? x.toISOString().slice(0, 10) : null);

test("4 months after a normal date", () => {
  assert.equal(iso(computeEligibleFrom(d("2026-01-15"))), "2026-05-15");
});

test("month-end clamps instead of rolling into the next month", () => {
  assert.equal(iso(addMonthsClamped(d("2026-10-31"), 4)), "2027-02-28");
  assert.equal(iso(addMonthsClamped(d("2027-10-31"), 4)), "2028-02-29"); // leap year
  assert.equal(iso(addMonthsClamped(d("2026-01-31"), 4)), "2026-05-31");
  assert.equal(iso(addMonthsClamped(d("2026-02-28"), 4)), "2026-06-28");
});

test("year rollover", () => {
  assert.equal(iso(computeEligibleFrom(d("2026-09-10"))), "2027-01-10");
  assert.equal(iso(computeEligibleFrom(d("2026-12-31"))), "2027-04-30");
});

test("first-time donor (no donation) is eligible now", () => {
  assert.equal(computeEligibleFrom(null), null);
  assert.equal(isEligible(null, d("2026-12-15")), true);
});

test("eligibility on the boundary day", () => {
  const eligibleFrom = d("2027-04-15");
  assert.equal(isEligible(eligibleFrom, d("2027-04-14")), false);
  assert.equal(isEligible(eligibleFrom, d("2027-04-15")), true);
  assert.equal(isEligible(eligibleFrom, d("2027-04-16")), true);
});

test("days until eligible", () => {
  assert.equal(daysUntilEligible(d("2027-04-15"), d("2027-04-10")), 5);
  assert.equal(daysUntilEligible(d("2027-04-15"), d("2027-04-15")), 0);
  assert.equal(daysUntilEligible(null, d("2027-04-15")), 0);
});

test("today uses the Asia/Colombo date, not UTC", () => {
  // 20:00 UTC on 14 Dec is already 01:30 on 15 Dec in Sri Lanka (UTC+5:30)
  assert.equal(iso(todayInColombo(new Date("2026-12-14T20:00:00Z"))), "2026-12-15");
  // 17:00 UTC on 14 Dec is 22:30 on 14 Dec in Sri Lanka
  assert.equal(iso(todayInColombo(new Date("2026-12-14T17:00:00Z"))), "2026-12-14");
});
