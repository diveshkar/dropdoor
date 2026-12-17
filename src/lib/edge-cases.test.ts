import { test } from "node:test";
import assert from "node:assert/strict";
import { BLOOD_GROUPS } from "./blood-groups";
import { toCsv } from "./csv";
import { computeEligibleFrom, daysUntilEligible, isEligible } from "./eligibility";
import { normalizeSriLankanPhone } from "./phone";
import { validateRequest } from "./requests";
import { validateRegistration } from "./validation";

const today = new Date("2026-12-15T00:00:00.000Z");
const iso = (x: Date | null) => (x ? x.toISOString().slice(0, 10) : null);

const form = {
  fullName: "Arun Kumar",
  phone: "077 123 4567",
  bloodGroup: "O_NEG",
  area: "Kinniya",
  dateOfBirth: "1995-03-14",
  lastDonationDate: "",
  healthDeclared: "on",
  consent: "on",
};

test("all eight blood groups, including the rare ones, register and can be requested", () => {
  assert.equal(BLOOD_GROUPS.length, 8);
  for (const g of BLOOD_GROUPS) {
    assert.ok(validateRegistration({ ...form, bloodGroup: g.value }, today).ok, `register ${g.value}`);
    assert.ok(
      validateRequest(
        { bloodGroup: g.value, unitsNeeded: "1", hospitalOrLocation: "Kinniya Hospital", urgency: "NORMAL" },
        new Date("2026-12-15T04:00:00.000Z"),
      ).ok,
      `request ${g.value}`,
    );
  }
});

test("Tamil and Sinhala names are accepted and survive a CSV export", () => {
  for (const name of ["அருண் குமார்", "කමල් පෙරේරා"]) {
    const r = validateRegistration({ ...form, fullName: name }, today);
    assert.ok(r.ok, name);
    if (r.ok) assert.equal(r.data.fullName, name);
    assert.ok(toCsv(["Name"], [[name]]).includes(name));
  }
});

test("the same person typed in many ways is one phone number", () => {
  const numbers = new Set(
    ["0712345678", "071 234 5678", "+94 71 234 5678", "94712345678", "0094-71-234-5678", "712345678"].map(
      (n) => normalizeSriLankanPhone(n),
    ),
  );
  assert.deepEqual([...numbers], ["+94712345678"]);
});

test("look-alike input is not a phone number", () => {
  for (const bad of ["٠٧١٢٣٤٥٦٧٨", "071 234 567", "071 234 56789", "+1 415 555 0100", "0112 345 678", "07l2345678"]) {
    assert.equal(normalizeSriLankanPhone(bad), null, bad);
  }
});

test("a donation on 29 February and on month-ends give the right next date", () => {
  assert.equal(iso(computeEligibleFrom(new Date("2028-02-29T00:00:00.000Z"))), "2028-06-29");
  assert.equal(iso(computeEligibleFrom(new Date("2026-08-31T00:00:00.000Z"))), "2026-12-31");
  assert.equal(iso(computeEligibleFrom(new Date("2026-10-30T00:00:00.000Z"))), "2027-02-28");
});

test("eligibility flips on exactly the right day", () => {
  const from = new Date("2026-12-15T00:00:00.000Z");
  assert.equal(isEligible(from, new Date("2026-12-14T00:00:00.000Z")), false);
  assert.equal(isEligible(from, new Date("2026-12-15T00:00:00.000Z")), true);
  assert.equal(daysUntilEligible(from, new Date("2026-12-14T00:00:00.000Z")), 1);
});

test("a donor who gave blood in the future is refused, not silently accepted", () => {
  const r = validateRegistration({ ...form, lastDonationDate: "2027-01-01" }, today);
  assert.ok(!r.ok && r.errors.lastDonationDate);
});

test("a very long or empty name is refused", () => {
  assert.ok(!validateRegistration({ ...form, fullName: "A".repeat(81) }, today).ok);
  assert.ok(!validateRegistration({ ...form, fullName: " " }, today).ok);
});

test("spreadsheet formulas typed as a name cannot run once exported", () => {
  const csv = toCsv(["Name"], [['=HYPERLINK("http://evil.example","click")'], ["@SUM(1+1)"]]);
  for (const line of csv.split("\r\n").slice(1, 3)) assert.ok(line.replace(/^"/, "").startsWith("'"), line);
});
