// After a comparison with `undefined` or `null`, and after `??`, a `T` has the type that `match` gives it: `Unmatched<T, undefined>`,
// `Unmatched<T, null>` or `Unmatched<T, undefined | null>`.

// @module: esnext

export {};

const present = <T>(v: T | undefined, other: Unmatched<T, undefined>): Unmatched<T, undefined> => v ?? other;
const list = <T>(v: T | undefined) => v !== undefined ? [v] : [];
const texts: string[] = list<string | undefined>("a");
const text: string = present<string>(undefined, "none");
console.log("present", text, present(1, 1), present<string | undefined>(undefined, "x"), texts, list(undefined), list<bigint | null>(null));

// The same type in every way
const byTest = <T>(v: T) => v !== undefined ? v : 0;
const byMatch = <T>(v: T) => match(v, (u: undefined) => 0, rest => rest);
const both = <T>(v: T) => v !== undefined && v !== null ? v : 0;
const bothReversed = <T>(v: T) => v !== null && v !== undefined ? v : 0;
const bothNested = <T>(v: T) => {
    if (v === null) return 0;
    if (v === undefined) return 0;
    return v;
};
const bothByOperator = <T>(v: T) => v ?? 0;
const bothByMatch = <T>(v: T) => match(v, (u: undefined) => 0, (n: null) => 0, rest => rest);
const bothByMatchReversed = <T>(v: T) => match(v, (n: null) => 0, (u: undefined) => 0, rest => rest);
const bothByOneHandler = <T>(v: T) => match(v, (n: null | undefined) => 0, rest => rest);
const mixed = <T>(v: T) => v !== undefined ? match(v, (n: null) => 0, rest => rest) : 0;
const written = <T>(v: T, a: Unmatched<T, null | undefined>): Unmatched<T, undefined | null>[] => [a, v ?? a, v !== null && v !== undefined ? v : a];
console.log("same", byTest(1), byMatch(1), both(1), bothReversed(1), bothNested(1), bothByOperator(1));
console.log("match", bothByMatch(1), bothByMatchReversed(null), bothByOneHandler(undefined), mixed(null), written<bigint | null>(null, 2));

// More tests rule out more.
const fewer = <T>(v: T, a: Unmatched<T, undefined | null>): { u: Unmatched<T, undefined>; n: Unmatched<T, null>; t: T } => ({ u: a, n: v ?? a, t: a });
const afterText = <T>(v: T) => match(v, (s: string) => null, rest => rest !== undefined ? rest : null);
const beforeText = <T>(v: T) => v !== undefined ? match(v, (s: string) => null, rest => rest) : null;
console.log("more", fewer<bigint | null>(null, 3), afterText<string | bigint | undefined>(1), beforeText<string | bigint | undefined>("a"));

// Constraints: what is left has the rest of it, and `null` isn't mentioned where it can't be.
const orNone = <T extends string | undefined>(v: T): string => v !== undefined ? v : "none";
const orNoneExact = <T extends string | undefined>(v: T) => v ?? "none";
const orNoneMatch = <T extends string | undefined>(v: T) => match(v, (u: undefined) => "none", rest => rest);
const exclaim = <T extends string | undefined>(v: T): string => v !== undefined ? `${v}!` : "none";
const add = <T extends double | undefined>(v: T, w: T): double => (v ?? 1.0) + (w ?? 2.0);
const inner = <T extends { q: string } | null>(v: T): string => v !== null ? v.q : "none";
const kind = <T extends { kind: "a"; x: 1 } | { kind: "b" } | undefined>(v: T): string => v !== undefined && v.kind === "a" ? `${v.x}` : "b";
const call = <T extends (x: string) => string>(v: T | undefined): string => v !== undefined ? v("called") : "none";
const yes = <T extends boolean | undefined>(v: T): string => v !== undefined && v ? "yes" : "no";
const size = <T extends string[]>(v: T | undefined): bigint => v?.length ?? 0;
const further = <T, U extends Unmatched<T, undefined | null>>(v: U): U => v ?? v;
console.log("constraints", orNone("a"), orNone(undefined), orNoneExact("a"), orNoneMatch(undefined), exclaim("a"), add(3, undefined), inner({ q: "q" }), inner(null));
console.log("kinds", kind({ kind: "a", x: 1 }), kind({ kind: "b" }), kind(undefined), call(x => x), call(undefined), yes(true), yes(undefined), size(["a"]), size(undefined));

// The other branch
const other = <T>(v: T | undefined): T | string => v === undefined ? "missing" : v;
const missing = <T>(v: T | undefined): T | string => v !== undefined ? v : "missing";
const isThree = <T extends Data>(v: T | undefined): boolean => v !== undefined && v === 3;
const isSame = <T extends Data>(v: T | null, w: T | null): boolean => v !== null && w !== null && v === w;
console.log("other", other(1), other(undefined), missing(null), isThree(3.0), isThree(3), isThree(undefined), isSame({ a: 1 }, { a: 1 }), isSame<string>(null, null));

// Properties
type Partly = { a?: string | null };
const property = <T extends Partly>(v: T): string => v.a !== undefined ? v.a ?? "null" : "none";
const exact = <T extends Partly>(a: T["a"]) => a ?? "none";
const byKey = <T, K extends keyof T>(v: T, k: K) => v[k] ?? "none";
const optionalKey = <T, K extends keyof T>(v: T | undefined, k: K): T[K] | undefined => v?.[k];
const checkedKey = <T, K extends keyof T>(v: T | null, k: K): T[K] | null => v !== null ? v[k] : null;
const chain = <T extends { q?: { r: string } }>(v: T | null) => v?.q?.r;
const inRecord = <T>(v: { x: T }) => v.x !== undefined ? { y: v.x } : null;
console.log("properties", property({ a: "a" }), property({ a: null }), property({}), exact<{ a: string }>("a"), byKey({ a: 1 }, "a"), byKey<{ a?: bigint }, "a">({}, "a"));
console.log("keys", optionalKey({ a: 1 }, "a"), optionalKey<{ a: bigint }, "a">(undefined, "a"), checkedKey({ a: 1 }, "a"), chain({ q: { r: "r" } }), chain({}), chain(null), inRecord({ x: 1 }));

// Loops
const first = <T>(vs: (T | undefined)[]) => {
    for (const v of vs) if (v !== undefined) return v;
    return null;
};
const allPairs = <T>(vs: (T | undefined | null)[]) => {
    for (const v of vs) {
        if (v === null) continue;
        for (const w of vs) if (v !== undefined && w !== undefined && w !== null) return { v, w };
    }
    return null;
};
const orStart = <T>(vs: (T | undefined | null)[], start: Unmatched<T, undefined | null>): Unmatched<T, undefined | null>[] => vs.map(v => v ?? start);
const repeated = <T>(v: T, next: (v: T) => T, n: bigint): T => v !== null && v !== undefined && n > 0 ? repeated(next(v), next, n - 1) : v;
console.log("loops", first([undefined, 1]), first<string>([]), allPairs([null, 1, 2]), orStart<bigint>([1, undefined, null, 2], 0), repeated<bigint | null>(1, v => null, 5));

// Inference from such a type, and passing it on
const identity = <U>(v: U): U => v;
const pair = <U>(v: U, w: U): U[] => [v, w];
const passOn = <T>(v: T | undefined, w: Unmatched<T, undefined>): Unmatched<T, undefined>[] => v !== undefined ? pair(identity(v), w) : pair(present(v, w), w);
const callback = <T>(v: T | undefined, f: (v: T) => string): string => v !== undefined ? f(v) : "none";
const mapped = <T>(vs: (T | undefined)[]): (Unmatched<T, undefined | null> | string)[] => vs.map(v => v ?? "none");
const chained = <T>(a: T | undefined, b: T | undefined, c: T): T => a ?? b ?? c;
console.log("inference", passOn("a", "b"), passOn<string>(undefined, "b"), callback(1, v => `${v}`), mapped([1, undefined]), chained(undefined, undefined, 3));

// Next to a record
const orEmpty = <T>(v: T | undefined) => v ?? {};
const orEmptyText = <T extends string | undefined>(v: T) => v ?? {};
const result: string | {} = orEmptyText("a");
console.log("record", orEmpty("a"), orEmpty(undefined), result);

// Functions keep their labels.
type F = (o: { x: 1 }) => string;
type G = (s: string) => string;
const f: F = o => "f";
const g: G = s => "g";
const show = (v: F | G): string => match(v, (h: F) => h({ x: 1 }), (h: G) => h(""));
const orElse = <T>(v: T | undefined, w: T) => v !== undefined ? v : w;
const functions = <T extends F | G | undefined>(v: T): string => v !== undefined ? show(v) : "none";
console.log("functions", show(orElse<F | G>(f, g)), show(orElse<F | G>(undefined, g)), functions<F | G>(f), functions<G>(g));

// With fixed types, nothing changes.
const fixed = (v: string | null | undefined) => v !== undefined && v !== null ? v : "none";
const orZero = (v: bigint | undefined) => v ?? 0;
console.log("fixed", fixed("a"), fixed(null), orZero(1), orZero(undefined));

// `T & {}` accepts only records and dictionaries, so its values can be spread.
const spread = <T>(v: T & {}) => ({ ...v, y: 2.0 });
const toRecord = <T>(v: T & {}): {} => v;
const orRecord = <T extends {}>(v: T | undefined, w: T & {}): T & {} => v ?? w;
const onlyRecord = <T extends string | { a: bigint }>(v: T & {}): bigint => match(v, (r: { a: bigint }) => r.a);
const whole = <T extends { a: bigint }>(v: T & {}): T => v;
type Records<T> = T & {};
const dictionary: Records<{ [key: string]: bigint }> = { a: 1 };
const union: Records<string | { a: bigint }> = { a: 1 };
console.log("records", spread<{ x: bigint; y: string }>({ x: 1, y: "" }), toRecord<{ a: 1 }>({ a: 1 }), orRecord(undefined, { a: 1 }), onlyRecord<string | { a: bigint }>({ a: 1 }));
console.log("types", whole({ a: 1 }), dictionary, union);
