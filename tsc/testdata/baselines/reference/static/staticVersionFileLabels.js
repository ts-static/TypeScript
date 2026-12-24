//// [tests/cases/static/staticVersionFileLabels.ts] ////

//// [swap.ts]
const inner = <T>(v: (() => T) | T): T | (() => T) => v;
export const swap = <T>(v: (() => T) | T): T | (() => T) => inner<T>(v);
export const same = <T>(v: (() => T) | T): (() => T) | T => v;

//// [main.ts]
import { swap, same } from "./swap.js";
type F = () => string;
const f: F = () => "f";
const probe = (v: F | (() => F)): string => match(v, (f: F) => "F " + f(), (g: () => F) => "G " + g()());
console.log(probe(swap<F>(f)), probe(swap<F>(() => f)), probe(same<F>(f)), probe(same<F>(() => f)));
console.log(swap(1.5), same("s"));


//// [swap.js]
const inner = (v) => v;
export const swap = (v) => inner(v);
export const same = (v) => v;
export { inner as __inner };
//// [main.js]
import { swap, same } from "./swap.js";
const f = () => "f";
const probe = (v) => v.label === 0 ? ((f) => "F " + f())(v) : ((g) => "G " + g()())(v);
console.log(probe(swap_1(__label_1(f, 1))), probe(swap_1(__label_1(() => f, 0))), probe(__convert_1(same_1(__label_1(f, 1)))), probe(__convert_1(same_1(__label_1(() => f, 0)))));
console.log(swap(1.5), same("s"));
function swap_1(v) { return inner_1(v); }
function inner_1(v) { return __convert_2(v); }
function same_1(v) { return v; }
function __label_1(f, label) {
    const original = f.original ?? f;
    return Object.defineProperties((...a) => original(...a), { label: { value: label }, original: { value: original } });
}
function __convert_1(v) {
    return v.label === 0 ? __label_1(v, 1) : __label_1(v, 0);
}
function __convert_2(v) {
    return v.label === 0 ? __label_1(v, 1) : __label_1(v, 0);
}
