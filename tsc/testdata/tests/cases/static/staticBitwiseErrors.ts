// On a `double`, JavaScript would drop the fraction, wrap it to 32 bits and turn `NaN` into 0.
const a = (v: double) => [~v, v & v, v | v, v ^ v, v << v, v >> v, v >>> v];
const b = (v: double | bigint) => [~v, v & v, v | v, v ^ v, v << v, v >> v, v >>> v];
const c = (v: double, n: bigint) => [v | 0, 1 & v, n << v, v >> n, 1.0 ^ 1, ~1.0, ~-1.0];
const d = (v: decimal, s: string, b: boolean, u: bigint | undefined, o: { x: bigint }) => [~v, ~s, ~b, ~u, ~o, v & 1, s | 1, b ^ 1, u << 1, o >> 1, b & b];

// JavaScript doesn't have it for `bigint`.
const e = (n: bigint) => [n >>> 1, 8 >>> 1];
