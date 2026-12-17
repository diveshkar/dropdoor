import { test } from "node:test";
import assert from "node:assert/strict";
import { cell, neutralize, row, toCsv } from "./csv";

test("values that a spreadsheet would run as a formula are neutralised", () => {
  for (const evil of ["=1+1", "+cmd|' /C calc'!A0", "-2+3", "@SUM(A1)", "\t=1", "\r=1", "  =HYPERLINK(\"http://x\")"]) {
    assert.ok(neutralize(evil).startsWith("'"), JSON.stringify(evil));
  }
});

test("normal text, including names with dashes inside, is left alone", () => {
  for (const ok of ["Arun Kumar", "Mary-Jane", "O'Brien", "Trincomalee Town and Gravets", "", "123"]) {
    assert.equal(neutralize(ok), ok);
  }
});

test("commas, quotes and line breaks are quoted so a row stays one row", () => {
  assert.equal(cell("Silva, Dr"), '"Silva, Dr"');
  assert.equal(cell('He said "hi"'), '"He said ""hi"""');
  assert.equal(cell("two\nlines"), '"two\nlines"');
});

test("a formula that also needs quoting is both neutralised and quoted", () => {
  assert.equal(cell('=A1,"x"'), `"'=A1,""x"""`);
});

test("empty values are empty cells and numbers pass through", () => {
  assert.equal(row(["a", null, undefined, 5]), "a,,,5");
  assert.equal(cell(-3), "-3"); // a real number is not text, so it is not a formula
});

test("a file has a BOM, CRLF line endings and one line per row", () => {
  const csv = toCsv(["Name", "Area"], [["Arun", "Kinniya"], ["=evil", "Muttur"]]);
  assert.ok(csv.startsWith("﻿Name,Area\r\n"));
  assert.equal(csv.split("\r\n").length, 4); // header, 2 rows, trailing empty
  assert.ok(csv.includes("'=evil,Muttur"));
});
