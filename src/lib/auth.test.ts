import { test } from "node:test";
import assert from "node:assert/strict";
import { hashPassword, passwordProblem, verifyPassword } from "./password";
import { signSession, verifySession } from "./session";

const secret = "test-secret-that-is-at-least-thirty-two-chars";

test("a password verifies, a wrong one doesn't, and hashes are salted", async () => {
  const a = await hashPassword("correct horse battery staple");
  const b = await hashPassword("correct horse battery staple");
  assert.notEqual(a, b);
  assert.ok(a.startsWith("scrypt$"));
  assert.equal(await verifyPassword("correct horse battery staple", a), true);
  assert.equal(await verifyPassword("correct horse battery stapl", a), false);
});

test("no stored hash never verifies", async () => {
  assert.equal(await verifyPassword("anything at all", null), false);
  assert.equal(await verifyPassword("anything at all", "garbage"), false);
});

test("weak passwords are refused with a reason", () => {
  const email = "admin@dropdoner.com";
  assert.ok(passwordProblem("short1!", email)); // too short (under 8)
  assert.ok(passwordProblem("admin@2000", email)); // contains "admin"
  assert.ok(passwordProblem("Admin@20002000", email)); // contains "admin"
  assert.ok(passwordProblem("dropdoner-2026-ok", email)); // contains the product name
  assert.ok(passwordProblem("aaaaaaaaaaaaaaaa", email)); // no variety
  assert.equal(passwordProblem("tide harbour lantern 4821", email), null);
});

test("a signed session returns the admin id", async () => {
  const token = await signSession("admin-1", secret);
  assert.equal(await verifySession(token, secret), "admin-1");
});

test("forged, tampered or missing sessions are rejected", async () => {
  const token = await signSession("admin-1", secret);
  assert.equal(await verifySession(token, "another-secret-that-is-also-long-enough-1"), null);
  assert.equal(await verifySession(token.slice(0, -2) + "xx", secret), null);
  assert.equal(await verifySession("not.a.token", secret), null);
  assert.equal(await verifySession(undefined, secret), null);
});
