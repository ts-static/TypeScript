//// [tests/cases/static/staticBitwise.ts] ////

//// [staticBitwise.ts]
// Bitwise operators work on `bigint`, which has any number of bits.
const n: bigint = 5;
const large: bigint = 2 ** 70;
console.log(~n, n & 3, n | 8, n ^ 1, n << 2, n >> 1);
console.log(~-1, -5 & 3, -5 | 2, -5 ^ 3, -5 >> 1, 1 << 40);
console.log(~large, large & large - 1, large | 1, large ^ large, large >> 68, ~5000000000);
const literal: 1 | 2 = n > 3 ? 1 : 2;
const bits: bigint = ~literal | literal << 4 & 0xff;
console.log(bits, `${~n}`, [1, 2, 3].map(v => v << 1 | 1));


//// [staticBitwise.js]
// Bitwise operators work on `bigint`, which has any number of bits.
const n = 5n;
const large = 2n ** 70n;
console.log(~n, n & 3n, n | 8n, n ^ 1n, n << 2n, n >> 1n);
console.log(~-1n, -5n & 3n, -5n | 2n, -5n ^ 3n, -5n >> 1n, 1n << 40n);
console.log(~large, large & large - 1n, large | 1n, large ^ large, large >> 68n, ~5000000000n);
const literal = n > 3n ? 1n : 2n;
const bits = ~literal | literal << 4n & 0xffn;
console.log(bits, `${~n}`, [1n, 2n, 3n].map(v => v << 1n | 1n));
export {};
