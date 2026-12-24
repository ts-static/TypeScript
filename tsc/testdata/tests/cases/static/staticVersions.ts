// A generic function is emitted several times if its behaviour depends on a type argument and contents can't show it.

type F = () => string;
type G = () => double;
const f: F = () => "f";
const g: G = () => 1.5;

// The type of a function.
const show = <T>(v: T): string => match(v, (s: string) => s, (f: () => string) => f(), rest => "other");
console.log(show("s"), show(f), show(g), show(1.5), show({ x: 1 }), show<F | G>(f), show<F | G>(g), show<string | F>(f));

// The inner types of `nest` are records, for which `show` behaves the same.
const nest = <T>(v: T, n: bigint): string => n === 0 ? show(v) : nest({ inner: v }, n - 1);
console.log(nest("s", 0), nest(f, 0), nest(g, 0), nest(f, 1), nest("s", 3));

// Passed at one type.
const map = <T, U>(xs: T[], convert: (v: T) => U): U[] => match(xs, (e: []) => [], ([first, ...rest]: [T, ...T[]]) => [convert(first), ...map(rest, convert)]);
console.log(map([f, f], show), map([g], show), map(["a", "b"], show), map([1.5], show<double>));
const stored: (v: F) => string = show;
console.log(stored(f));

// A type parameter in a handler.
const isT = <T>(v: string | double | null, w: T): string => match(v, (t: T) => "T", rest => "rest");
console.log(isT("s", "s"), isT("s", 1.5), isT(null, "s"), isT<string | null>(null, "s"), isT<{ x: 1 }>("s", { x: 1 }));
const inRecord = <T>(v: { x: string | double }, w: T) => match(v, (o: { x: T }) => o.x, rest => "rest");
console.log(inRecord({ x: "s" }, "t"), inRecord({ x: 1.5 }, "t"), inRecord({ x: 1.5 }, 2.5));
const either = <T, U>(v: T | U, w: T): string => match(v, (t: T) => "T", rest => "U");
console.log(either<string, double>("s", "s"), either<string, double>(1.5, "s"), either<{ x: 1 }, { x: 1; y: 2 }>({ x: 1, y: 2 }, { x: 1 }));

// What is left of a record that mentions T.
const cut = <T>(v: { x: T } | string) => match(v, (o: { x: 1 }) => null, rest => rest);
const uncut: { x: double } | string | null = cut<double>({ x: 1.5 });
console.log(uncut, cut<1 | "a">({ x: 1 }));

// The member that a value belongs to depends on T.
const drop = <T>(v: T | { x: 1; y: 2 }): T | { x: 1 } => v;
const written = (v: { x: 1; y: 2 } | null): { x: 1; y: 2 } | null | { x: 1 } => v;
console.log(drop<string>("s"), drop<string>({ x: 1, y: 2 }), drop<{ x: 1; y: 2 } | null>({ x: 1, y: 2 }), written({ x: 1, y: 2 }));
const dropped = <T>(v: T | { x: 1; y: 2 }, w: T): T | { x: 1 } => v;
console.log(dropped({ x: 1, y: 2 }, 1.5), dropped({ x: 1, y: 2 }, { x: 1, y: 2 }), dropped<{ x: 1 }>({ x: 1, y: 2 }, { x: 1 }));

// Labels of functions that have type T.
const orF = <T>(v: T, b: boolean): T | F => b ? v : f;
const call = (v: F | G): string => match(v, (f: F) => `F ${f()}`, (g: G) => `G ${g()}`);
const flip = (v: G | F): string => match(v, (g: G) => `G ${g()}`, (f: F) => `F ${f()}`);
const textOr = (v: double | F) => match(v, (d: double) => d, f => f());
console.log(textOr(orF(1.5, true)), flip(orF(g, true)), flip(orF(g, false)), call(orF(f, true)));
const pair = <T, U>(v: T, w: U, b: boolean): T | U => b ? v : w;
console.log(call(pair(f, g, true)), call(pair(f, g, false)), pair(1.5, "s", true));

// The function that a constraint describes accepts fewer properties.
const xy: { x: 1; y: 2 } = { x: 1, y: 2 };
const pass = <T extends { f: (v: { x: 1 }) => string }>(v: T): string => v.f(xy);
console.log(pass({ f: (v: { x: 1 }) => "x" }), pass({ f: (v: {}) => show(v) }));

// Local functions.
const outer = <T>(v: T) => {
    const inner = <U>(w: U): string => match(w, (t: T) => "T", (f: F) => `F ${f()}`, rest => "rest");
    return [inner(v), inner("s"), inner(f), inner(g)];
};
console.log(outer("s"), outer(f), outer(1.5));
function declared<T>(v: T): string { return show([v]) + show(v); }
console.log(declared(f), declared("s"));

// Functions of type T that are read from a union.
type Holder<T> = { k: 1; h: T } | { k: 2; h: F };
export const read = <T>(o: Holder<T>): T | F => o.h;
const pattern = <T>({ h }: Holder<T>): T | F => h;
const variable = <T>(o: Holder<T>): T | F => { const { h } = o; return h; };
console.log(call(read<G>({ k: 1, h: g })), call(pattern<G>({ k: 1, h: g })), call(variable<G>({ k: 2, h: f })), match(read({ k: 1, h: "s" }), (s: string) => s, f => f()));

// Other places that refer to a version.
const first = <T>(v: T): string => show(v), used = [first(f), first(1.5)];
const tools = { show: show<F>, first: (v: F): string => first(v) };
function byDefault<T>(v: T, s: string = show(v)): string { return s; }
const shadows = <T>(v: T): string => { const show_1 = "s"; return show(v); };
console.log(used, tools.show(f), tools.first(f), byDefault(f), byDefault(1.5), shadows(f), shadows(1.5));

// `Dog` converts to `Animal`, but not to a type parameter.
type Animal = { name: string };
type Dog = { name: string; bark: string };
const dog: Dog = { name: "d", bark: "w" };
const animal: Animal = { name: "a" };
const pick = <T, U>(t: T, u: U, b: boolean): T | U => b ? t : u;
const picked: Dog | Animal = pick<Animal, Dog>(animal, dog, false);
const swap = <T, U>(v: T | U): T | U => v;
console.log(picked, swap<Animal, Dog>(dog));

export {};
