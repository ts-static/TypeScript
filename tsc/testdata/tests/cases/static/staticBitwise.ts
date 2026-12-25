// Bitwise operators work on `bigint`, which has any number of bits.
const n: bigint = 5;
const large: bigint = 2 ** 70;
console.log(~n, n & 3, n | 8, n ^ 1, n << 2, n >> 1);
console.log(~-1, -5 & 3, -5 | 2, -5 ^ 3, -5 >> 1, 1 << 40);
console.log(~large, large & large - 1, large | 1, large ^ large, large >> 68, ~5000000000);
const literal: 1 | 2 = n > 3 ? 1 : 2;
const bits: bigint = ~literal | literal << 4 & 0xff;
console.log(bits, `${~n}`, [1, 2, 3].map(v => v << 1 | 1));
