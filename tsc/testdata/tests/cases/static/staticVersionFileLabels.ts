// Labels that change when type arguments are filled in, in functions of another file.

// @filename: swap.ts
const inner = <T>(v: (() => T) | T): T | (() => T) => v;
export const swap = <T>(v: (() => T) | T): T | (() => T) => inner<T>(v);
export const same = <T>(v: (() => T) | T): (() => T) | T => v;

// @filename: main.ts
import { swap, same } from "./swap.js";
type F = () => string;
const f: F = () => "f";
const probe = (v: F | (() => F)): string => match(v, (f: F) => "F " + f(), (g: () => F) => "G " + g()());
console.log(probe(swap<F>(f)), probe(swap<F>(() => f)), probe(same<F>(f)), probe(same<F>(() => f)));
console.log(match(swap(1.5), (d: double) => d, f => f()), match(same("s"), (s: string) => s, f => f()));
