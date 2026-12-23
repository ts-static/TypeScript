//// [tests/cases/static/staticMatchGenericErrors.ts] ////

//// [staticMatchGenericErrors.ts]
// A handler can be unreachable for every T, and some answers depend on T.

const again = <T>(v: T) => match(v, (s: string) => 1, (s: string) => 2, rest => 3);
const smaller = <T>(v: T) => match(v, (s: string) => 1, (a: "a") => 2, rest => 3);
const smallerRecord = <T>(v: T) => match(v, (o: { x: string }) => 1, (o: { x: "a"; y: string }) => 2, rest => 3);
const constraint = <T extends { x: 1 }>(v: T) => match(v, (s: string) => 1, rest => 2);
const covered = <T extends double | string>(v: T) => match(v, (s: string) => 1, (d: double) => 2, rest => 3);
const uncovered = <T extends double | string | null>(v: T) => match(v, (s: string) => 1, (d: double) => 2);
const uncoveredAny = <T>(v: T) => match(v, (s: string) => 1, (d: double) => 2);

// What is left isn't a string, and what is matched isn't a T.
const wrongRest = <T extends double | string>(v: T): string => match(v, (s: string) => s, rest => rest);
const wrongLiteral = <T>(v: T): T => match(v, (s: string) => "x", rest => rest);
const wrongUnmatched = <T>(v: T): Unmatched<T, null> => v;
const wrongResult: string = (<T>(v: T) => match(v, (n: null) => "none", rest => rest))<double | null>(null);

// Without the first member, the functions would need other labels, so it stays.
type Changed = { k: "a"; f: () => string } | { k: string; f: () => double } | { k: string; f: () => boolean };
const cut = <T>(v: T) => match(v, (o: { k: "a" }) => null, rest => rest);
const wrongLabels = (v: Changed): { k: string; f: () => double } | { k: string; f: () => boolean } | null => cut<Changed>(v);

// These need versions of the function.
const parameter = <T>(v: string | T, w: T) => match(v, (t: T) => 1, rest => 2);
const inRecord = <T>(v: string | T, w: T) => match(v, (o: { x: T }) => 1, rest => 2);
const functions = <T>(v: T) => match(v, (f: () => string) => 1, rest => 2);
const functionInRecord = <T>(v: T) => match(v, (o: { f: () => string }) => 1, rest => 2);

// A `bigint` is no `double`, also if its type is a literal.
const literal = (v: 3 | string) => match(v, (d: double) => 1, rest => 2);
const literalInRecord = (v: { x: 3 }) => match(v, (o: { x: double }) => 1, rest => 2);

export {};


//// [staticMatchGenericErrors.js]
// A handler can be unreachable for every T, and some answers depend on T.
import { Error as __Error } from "./ts-static-runtime.mjs";
const again = (v) => match(v, (s) => 1n, (s) => 2n, rest => 3n);
const smaller = (v) => match(v, (s) => 1n, (a) => 2n, rest => 3n);
const smallerRecord = (v) => match(v, (o) => 1n, (o) => 2n, rest => 3n);
const constraint = (v) => match(v, (s) => 1n, rest => 2n);
const covered = (v) => match(v, (s) => 1n, (d) => 2n, rest => 3n);
const uncovered = (v) => match(v, (s) => 1n, (d) => 2n);
const uncoveredAny = (v) => match(v, (s) => 1n, (d) => 2n);
// What is left isn't a string, and what is matched isn't a T.
const wrongRest = (v) => typeof v === "string" ? ((s) => s)(v) : (rest => rest)(v);
const wrongLiteral = (v) => typeof v === "string" ? ((s) => "x")(v) : (rest => rest)(v);
const wrongUnmatched = (v) => v;
const wrongResult = ((v) => v === null ? ((n) => "none")(v) : (rest => rest)(v))(null);
const cut = (v) => typeof v === "object" && v !== null && !Array.isArray(v) && !(v instanceof __Error) && v.k === "a" ? ((o) => null)(__convert_1(v)) : (rest => rest)(v);
const wrongLabels = (v) => cut(v);
// These need versions of the function.
const parameter = (v, w) => match(v, (t) => 1n, rest => 2n);
const inRecord = (v, w) => match(v, (o) => 1n, rest => 2n);
const functions = (v) => match(v, (f) => 1n, rest => 2n);
const functionInRecord = (v) => match(v, (o) => 1n, rest => 2n);
// A `bigint` is no `double`, also if its type is a literal.
const literal = (v) => match(v, (d) => 1n, rest => 2n);
const literalInRecord = (v) => match(v, (o) => 1n, rest => 2n);
function __convert_1(v) {
    return { k: v.k };
}
//// [ts-static-runtime.mjs]
// The runtime of ts-static. All files of a program share it, so that they recognise each other's values.

// An expected failure. Unlike an error of JavaScript, it has no stack trace.
export class Error {
    constructor(message) {
        this.message = message;
    }
}
