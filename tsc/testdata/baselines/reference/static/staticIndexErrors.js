//// [tests/cases/static/staticIndexErrors.ts] ////

//// [staticIndexErrors.ts]
const xs = ["a", "b"];
const n: bigint = 1;
const a = xs[1.0];
const b = (x: double) => xs[x];
const c = "text"[0.5];
type D = string[][double];
const q = <K extends double>(k: K) => xs[k];
type R<K extends double> = string[][K];

const pair: [string, boolean] = ["a", true];
const e = pair[-1];
const f = pair[2];

const record: { x: string } = { x: "a" };
const g = record[0];
const h = record[n];
const dictionary: { [key: string]: string } = {};
const i = dictionary[1];
const p = dictionary[1.5];
const byDouble: { [key: double]: string } = {};
const j = byDouble[n];

const { length } = xs;
const { length: k } = "text";
const l: { length: bigint } = xs;
const m = (v: string | { length: bigint }): bigint => v.length;
const o: double = xs.length;


//// [staticIndexErrors.js]
const xs = ["a", "b"];
const n = 1n;
const a = xs[1.0];
const b = (x) => xs[x];
const c = "text"[0.5];
const q = (k) => xs[k];
const pair = ["a", true];
const e = pair[-1];
const f = pair[2];
const record = { x: "a" };
const g = record[0];
const h = record[Number(n)];
const dictionary = {};
const i = dictionary[1];
const p = dictionary[1.5];
const byDouble = {};
const j = byDouble[Number(n)];
const { length } = xs;
const { length: k } = "text";
const l = xs;
const m = (v) => v.length;
const o = BigInt(xs.length);
export {};
