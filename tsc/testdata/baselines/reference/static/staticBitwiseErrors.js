//// [tests/cases/static/staticBitwiseErrors.ts] ////

//// [staticBitwiseErrors.ts]
// On a `double`, JavaScript would drop the fraction, wrap it to 32 bits and turn `NaN` into 0.
const a = (v: double) => [~v, v & v, v | v, v ^ v, v << v, v >> v, v >>> v];
const b = (v: double | bigint) => [~v, v & v, v | v, v ^ v, v << v, v >> v, v >>> v];
const c = (v: double, n: bigint) => [v | 0, 1 & v, n << v, v >> n, 1.0 ^ 1, ~1.0, ~-1.0];
const d = (v: decimal, s: string, b: boolean, u: bigint | undefined, o: { x: bigint }) => [~v, ~s, ~b, ~u, ~o, v & 1, s | 1, b ^ 1, u << 1, o >> 1, b & b];

// JavaScript doesn't have it for `bigint`.
const e = (n: bigint) => [n >>> 1, 8 >>> 1];


//// [staticBitwiseErrors.js]
// On a `double`, JavaScript would drop the fraction, wrap it to 32 bits and turn `NaN` into 0.
const a = (v) => [~v, v & v, v | v, v ^ v, v << v, v >> v, v >>> v];
const b = (v) => [~v, v & v, v | v, v ^ v, v << v, v >> v, v >>> v];
const c = (v, n) => [v | 0n, 1n & v, n << v, v >> n, 1.0 ^ 1n, ~1.0, ~-1.0];
const d = (v, s, b, u, o) => [~v, ~s, ~b, ~u, ~o, v & 1n, s | 1n, b ^ 1n, u << 1n, o >> 1n, b & b];
// JavaScript doesn't have it for `bigint`.
const e = (n) => [n >>> 1n, 8n >>> 1n];
export {};
