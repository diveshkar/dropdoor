export type RegisterField =
  | "fullName"
  | "phone"
  | "bloodGroup"
  | "area"
  | "dateOfBirth"
  | "lastDonationDate"
  | "healthDeclared"
  | "consent";

export const REGISTER_FIELDS: RegisterField[] = [
  "fullName",
  "phone",
  "bloodGroup",
  "area",
  "dateOfBirth",
  "lastDonationDate",
  "healthDeclared",
  "consent",
];

export type RegisterValues = Partial<Record<RegisterField, string>>;

export type RegisterState = {
  errors: Partial<Record<RegisterField, string>>;
  formError?: string;
  /** What the person typed, so a failed submit never wipes the form. */
  values: RegisterValues;
};

export const initialRegisterState: RegisterState = { errors: {}, values: {} };

export type LoginState = { error?: string; email?: string };
