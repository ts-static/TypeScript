// The order of a union is the same in every file, whichever file is checked first.

// @filename: types.ts
export type A = { n: double };
export type B = { n: bigint };
export type AB = A | B;
export type BA = B | A;
export const o: { n: 1 } = { n: 1 }; // Belongs to both
export const pick = (b: boolean, v: A, w: B) => b ? w : v;

// @filename: one.ts
import { A, B, BA, AB, o } from "./types.js";
export const ba: BA = o;
export const ab: AB = o;
export const direct: (B | A)[] = [o];

// @filename: two.ts
import { A, B, AB, BA, o } from "./types.js";
export const ab: AB = o;
export const ba: BA = o;
export const direct: (A | B)[] = [o];

// @filename: main.ts
import * as one from "./one.js";
import * as two from "./two.js";
import { pick, o } from "./types.js";
const picked: typeof pick extends (...args: infer P) => infer R ? R : string = o;
console.log(one.ab, one.ba, one.direct, two.ab, two.ba, two.direct, picked);
