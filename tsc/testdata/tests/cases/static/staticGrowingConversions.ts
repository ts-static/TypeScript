// Conversions between types that contain ever larger versions of themselves. They compile if no value changes, or if every level
// needs the same code, which is one function that calls itself. See staticGrowingConversionsErrors.ts for the errors.

type Nested<T> = { v: T; n?: Nested<T[]> };
type Plain<S> = { v: S; n?: Plain<S> };
type Named<S> = { v: S; w: string; n?: Named<S> };

// No value changes
const texts = (x: Nested<"a">): Nested<string> => x;
console.log(texts({ v: "a", n: { v: ["a"] } }));
const literals = (x: Nested<3>): Nested<bigint> => x;
console.log(literals({ v: 3, n: { v: [3] } }));
const plain = (x: Plain<[]>): Nested<string[]> => x;
console.log(plain({ v: [], n: { v: [] } }));

// Every level loses `w`
const named: Named<[]> = { v: [], w: "a", n: { v: [], w: "b", n: { v: [], w: "c" } } };
const nested: Nested<string[]> = named;
console.log(nested);

// In handlers of `match`
const count = (x: Plain<[]> | string): bigint => match(x, (n: Nested<string[]>) => n.v.length, rest => 1);
console.log(count({ v: [] }), count("a"));
const drop = (x: Named<[]> | string) => match(x, (n: Nested<string[]>) => n, rest => rest);
console.log(drop(named), drop("a"));
const inRecord = (x: { a: Named<[]> } | { a: string }) => match(x, (r: { a: Nested<string[]> }) => r, rest => rest);
console.log(inRecord({ a: named }), inRecord({ a: "a" }));

// Inside of other types
type Log = { at: Named<[]>; more: string; sub?: Log };
type ShortLog = { at: Nested<string[]>; sub?: ShortLog };
const log = (x: Log): ShortLog => x;
console.log(log({ at: { v: [], w: "a" }, more: "m", sub: { at: { v: [], w: "b" }, more: "m" } }));
const all = (x: { [key: string]: Named<[]>[] }): { [key: string]: (Nested<string[]> | null)[] } => x;
console.log(all({ x: [named] }));

// Unions, tuples and dictionaries that grow
type Tagged<T> = { kind: "leaf"; leaf: T; tag: string } | { kind: "node"; node: Tagged<[T, T]>; names: { [key: string]: T } };
type Tree<T> = { kind: "leaf"; leaf: T } | { kind: "node"; node: Tree<[T, T]>; names: { [key: string]: T } };
const tree = (x: Tagged<"a">): Tree<string> => x;
console.log(tree({ kind: "node", node: { kind: "leaf", leaf: ["a", "a"], tag: "t" }, names: { x: "a" } }));

// The part that changes is the same on every level
type Owned<S, T> = { v: S; owner: T | null; n?: Owned<S[], T> };
const owned = (x: Owned<"a", { name: string; mail: string }>): Owned<string, { name: string }> => x;
console.log(owned({ v: "a", owner: null, n: { v: ["a"], owner: { name: "Ann", mail: "ann@example.com" } } }));

// It depends on the level which member takes a value, but none of them changes it.
type Inner<S> = { v: S; n?: Inner<{ i: S }> };
type Either<S> = { v: { i: "a" } | S; n?: Either<{ i: S }> };
const either = (x: Inner<"a">): Either<string> => x;
console.log(either({ v: "a", n: { v: { i: "a" } } }));

// Functions: a parameter and a result lose a property on every level.
type Wide<T> = { f: (x: { p: T }) => { p: T; q: string }; n?: Wide<T[]> };
type Narrow<T> = { f: (x: { p: T; r: bigint }) => { p: T }; n?: Narrow<T[]> };
const narrow = (x: Wide<string>): Narrow<string> => x;
const functions = narrow({
    f: x => { console.log(x); return { p: x.p, q: "q" }; },
    n: { f: x => { console.log(x); return { p: x.p, q: "q" }; } },
});
console.log(functions.f({ p: "a", r: 1 }), functions.n?.f({ p: ["b"], r: 2 }));

// Generic code
type Named2<S> = { v: S; w: string; n?: Named2<S[]> };
type Maybe<S> = { v?: S | null; n?: Maybe<S[]> };
const generic = <T>(x: Named2<T>): Maybe<T> => x;
console.log(generic<string>({ v: "a", w: "a", n: { v: ["b"], w: "b" } }));

// Every version is the same type
type Left<S, T> = { v: S; n?: Left<T, S> };
type Right<S> = { v: { p: S }; n?: Right<S> };
const swap = (x: Left<{ p: string; q: string }, { p: string; q: string }>): Right<string> => x;
console.log(swap({ v: { p: "a", q: "b" }, n: { v: { p: "c", q: "d" } } }));

// The value has the type of a member on every level, so it stays as it is
type OrT<T> = { v: { p: string } | T; n?: OrT<T[]> };
const orT = (x: Nested<{ p: string; q: string }>): OrT<{ p: string; q: string }> => x;
console.log(orT({ v: { p: "a", q: "b" }, n: { v: [{ p: "c", q: "d" }] } }));

export {};
