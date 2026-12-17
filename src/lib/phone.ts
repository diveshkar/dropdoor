/**
 * Normalize a Sri Lankan mobile number to E.164 (+94XXXXXXXXX).
 *
 * Accepts: 0771234567, 077 123 4567, 077-123-4567, 771234567,
 *          +94771234567, 94771234567, 0094771234567.
 * Returns null for anything that is not a Sri Lankan mobile number
 * (mobile numbers start 07x; landlines are rejected on purpose, because
 * outreach is by WhatsApp / SMS).
 *
 * Normalizing before saving is what makes the unique index on `donors.phone`
 * catch duplicates written in different formats.
 */
export function normalizeSriLankanPhone(input: string): string | null {
  let s = input.trim().replace(/[\s\-().]/g, "");

  if (s.startsWith("+")) s = s.slice(1);
  if (s.startsWith("00")) s = s.slice(2);

  let national: string; // the 9 digits after the country code
  if (s.startsWith("94") && s.length === 11) {
    national = s.slice(2);
  } else if (s.startsWith("0") && s.length === 10) {
    national = s.slice(1);
  } else if (s.length === 9) {
    national = s;
  } else {
    return null;
  }

  if (!/^7[0-9]{8}$/.test(national)) return null;
  return `+94${national}`;
}
