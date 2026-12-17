/**
 * CSV for spreadsheets. Two dangers are handled here:
 *  1. Quoting: commas, quotes and line breaks inside a value must not break the row.
 *  2. Formula injection: a cell that starts with = + - @ (or a tab / carriage return) is run as a formula by
 *     Excel and Google Sheets. Anyone can register with such a name, so every text cell is neutralised
 *     by putting a ' in front, which spreadsheets show as plain text.
 */

const FORMULA_START = /^[\s]*[=+\-@\t\r]/;

/** Make one text value safe to open in a spreadsheet. */
export function neutralize(value: string): string {
  return FORMULA_START.test(value) ? `'${value}` : value;
}

/** One cell: neutralise, then quote if needed. Numbers and dates are passed as already-formatted text. */
export function cell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return "";
  const text = typeof value === "number" ? String(value) : neutralize(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function row(values: (string | number | null | undefined)[]): string {
  return values.map(cell).join(",");
}

/** A whole file. Starts with a byte-order mark so Excel reads Tamil and Sinhala names correctly. */
export function toCsv(header: string[], rows: (string | number | null | undefined)[][]): string {
  return "﻿" + [row(header), ...rows.map(row)].join("\r\n") + "\r\n";
}
