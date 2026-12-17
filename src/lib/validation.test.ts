import { test } from "node:test";
import assert from "node:assert/strict";
import { ageOn, parseCalendarDate, validateRegistration } from "./validation";

const today = new Date("2026-12-15T00:00:00.000Z");

const good = {
  fullName: "  Arun   Kumar ",
  phone: "077 123 4567",
  bloodGroup: "O_NEG",
  area: "Kinniya",
  dateOfBirth: "1995-03-14",
  lastDonationDate: "",
  healthDeclared: "on",
  consent: "on",
};

test("a complete form is accepted and tidied", () => {
  const r = validateRegistration(good, today);
  assert.ok(r.ok);
  if (r.ok) {
    assert.equal(r.data.fullName, "Arun Kumar");
    assert.equal(r.data.phone, "+94771234567");
    assert.equal(r.data.lastDonationDate, null);
  }
});

test("every missing required field is reported", () => {
  const r = validateRegistration({}, today);
  assert.ok(!r.ok);
  if (!r.ok) {
    assert.deepEqual(Object.keys(r.errors).sort(), [
      "area",
      "bloodGroup",
      "consent",
      "dateOfBirth",
      "fullName",
      "healthDeclared",
      "phone",
    ]);
  }
});

test("age limits are checked on the birthday itself", () => {
  assert.equal(ageOn(parseCalendarDate("2008-12-15")!, today), 18);
  assert.equal(ageOn(parseCalendarDate("2008-12-16")!, today), 17);
  assert.ok(validateRegistration({ ...good, dateOfBirth: "2008-12-16" }, today).ok === false);
  assert.ok(validateRegistration({ ...good, dateOfBirth: "2008-12-15" }, today).ok);
  assert.ok(!validateRegistration({ ...good, dateOfBirth: "1965-12-15" }, today).ok); // 61 -> too old
  assert.ok(validateRegistration({ ...good, dateOfBirth: "1966-01-01" }, today).ok);
});

test("dates must be real calendar dates", () => {
  assert.equal(parseCalendarDate("2026-02-30"), null);
  assert.equal(parseCalendarDate("15/12/2026"), null);
  assert.ok(parseCalendarDate("2028-02-29"));
});

test("last donation: optional, never in the future", () => {
  assert.ok(validateRegistration({ ...good, lastDonationDate: "2026-09-01" }, today).ok);
  const future = validateRegistration({ ...good, lastDonationDate: "2026-12-16" }, today);
  assert.ok(!future.ok);
  const beforeBirth = validateRegistration({ ...good, lastDonationDate: "1990-01-01" }, today);
  assert.ok(!beforeBirth.ok);
});

test("unknown area or blood group is rejected", () => {
  const r = validateRegistration({ ...good, area: "Colombo", bloodGroup: "X_POS" }, today);
  assert.ok(!r.ok);
  if (!r.ok) {
    assert.ok(r.errors.area);
    assert.ok(r.errors.bloodGroup);
  }
});

test("the upper age limit applies to new donors, not to edits of people already on the list", () => {
  const form = {
    fullName: "Older Donor",
    phone: "077 123 4567",
    bloodGroup: "O_POS",
    area: "Kinniya",
    dateOfBirth: "1950-01-01",
    healthDeclared: "on",
    consent: "on",
  };
  const today = new Date("2026-12-17T00:00:00.000Z");
  assert.equal(validateRegistration(form, today).ok, false);
  assert.equal(validateRegistration(form, today, { existingDonor: true }).ok, true);
});
