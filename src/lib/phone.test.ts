import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizeSriLankanPhone } from "./phone";

test("different formats of the same number normalize identically", () => {
  const formats = [
    "0771234567",
    "077 123 4567",
    "077-123-4567",
    "771234567",
    "+94771234567",
    "+94 77 123 4567",
    "94771234567",
    "0094771234567",
    " (077) 123-4567 ",
  ];
  for (const f of formats) {
    assert.equal(normalizeSriLankanPhone(f), "+94771234567", f);
  }
});

test("rejects numbers that are not Sri Lankan mobiles", () => {
  const bad = [
    "",
    "abc",
    "0261234567", // landline (Trincomalee 026)
    "077123456", // too short
    "07712345678", // too long
    "+14155550123", // US
    "0871234567", // not 07x
  ];
  for (const b of bad) {
    assert.equal(normalizeSriLankanPhone(b), null, b);
  }
});
