import { test } from "node:test";
import assert from "node:assert/strict";
import { buildMessage, whatsappUrl } from "./outreach";
import { colomboLocalToDate, contactCutoff, CONTACT_COOLDOWN_DAYS, matchingDonorsWhere, validateRequest } from "./requests";

const now = new Date("2026-12-15T04:00:00.000Z"); // 09:30 in Sri Lanka

const good = {
  bloodGroup: "O_NEG",
  unitsNeeded: "2",
  hospitalOrLocation: "  Trincomalee   General Hospital ",
  urgency: "URGENT",
  neededBy: "",
  contactName: "Dr Silva",
  contactPhone: "026 222 2261",
};

test("a complete request is accepted and tidied", () => {
  const r = validateRequest(good, now);
  assert.ok(r.ok);
  if (r.ok) {
    assert.equal(r.data.hospitalOrLocation, "Trincomalee General Hospital");
    assert.equal(r.data.unitsNeeded, 2);
    assert.equal(r.data.neededBy, null);
  }
});

test("contact details are optional", () => {
  const r = validateRequest({ ...good, contactName: "", contactPhone: "" }, now);
  assert.ok(r.ok);
  if (r.ok) {
    assert.equal(r.data.contactName, null);
    assert.equal(r.data.contactPhone, null);
  }
});

test("bad units, group, urgency and phone are each reported", () => {
  for (const units of ["0", "21", "1.5", "abc", ""]) {
    const r = validateRequest({ ...good, unitsNeeded: units }, now);
    assert.ok(!r.ok && r.errors.unitsNeeded, `units ${units}`);
  }
  const r = validateRequest({ ...good, bloodGroup: "X", urgency: "SOON", contactPhone: "12" }, now);
  assert.ok(!r.ok);
  if (!r.ok) {
    assert.ok(r.errors.bloodGroup && r.errors.urgency && r.errors.contactPhone);
  }
});

test("needed-by is read as Sri Lanka time", () => {
  // 18:30 in Sri Lanka is 13:00 UTC
  assert.equal(colomboLocalToDate("2026-12-15T18:30")?.toISOString(), "2026-12-15T13:00:00.000Z");
  assert.equal(colomboLocalToDate("2026-02-30T10:00"), null);
  assert.equal(colomboLocalToDate("tomorrow"), null);
});

test("needed-by in the past is refused, in the future is accepted", () => {
  assert.ok(!validateRequest({ ...good, neededBy: "2026-12-14T10:00" }, now).ok);
  assert.ok(validateRequest({ ...good, neededBy: "2026-12-15T18:30" }, now).ok);
});

test("the message is short, names the place, and carries the reply link", () => {
  const text = buildMessage({
    firstName: "Arun",
    groupLabel: "O−",
    units: 1,
    location: "Trincomalee General Hospital",
    urgency: "CRITICAL",
    neededBy: new Date("2026-12-15T13:00:00.000Z"),
    link: "https://example.org/r/abc",
  });
  assert.match(text, /^Hello Arun,/);
  assert.match(text, /CRITICAL: 1 unit of O− blood needed at Trincomalee General Hospital by 15 Dec, 6:30 pm\./);
  assert.match(text, /https:\/\/example\.org\/r\/abc/);
});

test("whatsapp link uses digits only and encodes the text", () => {
  const url = whatsappUrl("+94771234567", "Hi there\nline 2 & more");
  assert.ok(url.startsWith("https://wa.me/94771234567?text="));
  assert.ok(url.includes("Hi%20there%0Aline%202%20%26%20more"));
});

test("matching excludes donors already contacted for this request or contacted recently", () => {
  const today = new Date("2026-12-15T00:00:00.000Z");
  const since = contactCutoff(now);
  assert.equal(now.getTime() - since.getTime(), CONTACT_COOLDOWN_DAYS * 86_400_000);
  const where = matchingDonorsWhere("req1", "O_NEG", today, since) as { AND: unknown[] };
  assert.deepEqual(where.AND[0], { bloodGroup: "O_NEG" });
  assert.deepEqual(where.AND[2], { outreach: { none: { OR: [{ requestId: "req1" }, { sentAt: { gte: since } }] } } });
});
