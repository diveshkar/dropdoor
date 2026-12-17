/**
 * Best-effort limit per IP. Memory is per server instance, so on serverless it slows
 * casual abuse but is not a hard guarantee. CAPTCHA is deliberately left out of this version.
 */
const hits = new Map<string, number[]>();

export function tooManyAttempts(key: string, max = 6, windowMs = 60 * 60 * 1000): boolean {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) {
    for (const [k, v] of hits) if (v.every((t) => now - t >= windowMs)) hits.delete(k);
  }
  return recent.length > max;
}
