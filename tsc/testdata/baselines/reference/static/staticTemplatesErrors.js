//// [tests/cases/static/staticTemplatesErrors.ts] ////

//// [staticTemplatesErrors.ts]
// Texts that don't fit, and handlers that are missing or never reached.

const hex: `${double}` = "0x10";
const spaces: `${double}` = " 1 ";
const empty: `${double}` = "";
const blank: `${double}` = " ";
const fraction: `${bigint}` = "1.0";
const hexInteger: `${bigint}` = "0x10";
const exponent: `${bigint}` = "1e3";
const noExponent: `${double}` = "1e";
const notDecimal: `${decimal}` = "NaN";

const taken = (v: string) => match(v, (s: `/users/${string}`) => 1, (s: `/users/${bigint}`) => 2, rest => 3);
const never = (v: `/users/${string}`) => match(v, (s: `/posts/${string}`) => 1, rest => 2);
const missing = (v: string) => match(v, (s: `a${string}`) => 1);
const missingMember = (v: `a${string}` | `b${string}`) => match(v, (s: `a${string}`) => 1);
const sameNumbers = (v: `${double}px`) => match(v, (s: "0x10px") => 1, rest => 2);

// Choices are covered one by one.
type Size = `${double}${"px" | "%"}`;
type Shade = `${"light" | "dark"}-${"red" | "blue"}`;
const missingUnit = (v: Size) => match(v, (s: `${double}px`) => 1);
const missingShade = (v: Shade) => match(v, (s: `light-${string}`) => 1, (s: "dark-red") => 2);
const covered = (v: Shade) => match(v, (s: `light-${string}`) => 1, (s: "dark-red") => 2, (s: "dark-blue") => 3, (s: "light-red") => 4);
const disjoint = (v: Size) => match(v, (s: `${double}px`) => 1, (s: `${double}em`) => 2, rest => 3);

export {};


//// [staticTemplatesErrors.js]
// Texts that don't fit, and handlers that are missing or never reached.
const hex = "0x10";
const spaces = " 1 ";
const empty = "";
const blank = " ";
const fraction = "1.0";
const hexInteger = "0x10";
const exponent = "1e3";
const noExponent = "1e";
const notDecimal = "NaN";
const taken = (v) => match(v, (s) => 1n, (s) => 2n, rest => 3n);
const never = (v) => match(v, (s) => 1n, rest => 2n);
const missing = (v) => match(v, (s) => 1n);
const missingMember = (v) => match(v, (s) => 1n);
const sameNumbers = (v) => match(v, (s) => 1n, rest => 2n);
const missingUnit = (v) => match(v, (s) => 1n);
const missingShade = (v) => match(v, (s) => 1n, (s) => 2n);
const covered = (v) => match(v, (s) => 1n, (s) => 2n, (s) => 3n, (s) => 4n);
const disjoint = (v) => match(v, (s) => 1n, (s) => 2n, rest => 3n);
export {};
