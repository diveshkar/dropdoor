import type { BloodGroup } from "@/generated/prisma/enums";

/** `label` uses a true minus sign (U+2212); it lines up with the plus and reads better at large sizes. */
export const BLOOD_GROUPS: { value: BloodGroup; label: string }[] = [
  { value: "A_POS", label: "A+" },
  { value: "A_NEG", label: "A\u2212" },
  { value: "B_POS", label: "B+" },
  { value: "B_NEG", label: "B\u2212" },
  { value: "AB_POS", label: "AB+" },
  { value: "AB_NEG", label: "AB\u2212" },
  { value: "O_POS", label: "O+" },
  { value: "O_NEG", label: "O\u2212" },
];

export function isBloodGroup(v: string): v is BloodGroup {
  return BLOOD_GROUPS.some((g) => g.value === v);
}
