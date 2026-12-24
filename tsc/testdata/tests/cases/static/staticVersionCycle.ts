// Two files that import each other.

// @filename: even.ts
import { odd } from "./odd.js";
export const name = "even";
export const even = <T>(v: T, n: bigint): string => n === 0 ? match(v, (f: () => string) => name + f(), rest => name) : odd(v, n - 1);

// @filename: odd.ts
import { even } from "./even.js";
export const name = "odd";
export const odd = <T>(v: T, n: bigint): string => n === 0 ? match(v, (f: () => string) => name + f(), rest => name) : even(v, n - 1);

// @filename: main.ts
import { even } from "./even.js";
import { odd } from "./odd.js";
console.log(even(() => "f", 1), odd(() => "f", 1), even("s", 2), odd(1.5, 2));
