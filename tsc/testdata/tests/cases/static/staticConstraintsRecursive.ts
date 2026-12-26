// Whether a type argument satisfies its constraint, for types that contain themselves. TypeScript assumes that it does when
// it has looked at three levels, or when a type is compared with itself with other type arguments.

// Ever larger types are compared by their declarations
type N<T> = { v: T; n?: N<T[]> };
type O<T> = { v: T; w: string; n?: O<T[]> };
const first = <T extends N<string>>(t: T): string => t.v;
const second = <T extends N<string>>(t: T): string[] | undefined => t.n?.v;
console.log(first<N<"a">>({ v: "a" }), second<N<"a">>({ v: "a", n: { v: ["a", "a"] } }));
console.log(first<O<string>>({ v: "b", w: "w" }), second({ v: "b", n: { v: ["c"] } }));

// Also in unions, functions, dictionaries and tuples
type Tree<T> = null | { kind: "leaf"; leaf: T } | { kind: "node"; node: Tree<[T, T]>; names: { [key: string]: T } };
const isNode = <T extends Tree<string>>(t: T): boolean => match(t, (t: { kind: "node" }) => true, rest => false);
console.log(isNode<Tree<"a">>(null), isNode<Tree<"a">>({ kind: "node", node: null, names: {} }));
type Calls<T> = { call: (f: (v: T) => bigint) => bigint; n?: Calls<{ inner: T }> };
const call = <T extends Calls<string>>(t: T): bigint => t.call(v => v.length);
console.log(call<Calls<"a">>({ call: f => f("a") }));

// Two declarations that use each other
type Even<T> = { v: T; n?: Odd<T[]> };
type Odd<T> = { v: T; n?: Even<T[]>; odd?: true };
const even = <T extends Even<string>>(t: T): string => t.v;
console.log(even<Even<"a">>({ v: "a" }), even<Odd<"b">>({ v: "b", odd: true }));

// A type parameter of the function around
const outer = <U>(u: U): U => {
    const inner = <T extends N<U>>(t: T): U => t.v;
    return inner<O<U>>({ v: u, w: "w" });
};
console.log(outer("u"));

// Types that don't grow
type List<T> = { v: T; n?: List<T> };
const list = <T extends List<string>>(t: T): string | undefined => t.n?.v;
console.log(list<List<"a" | "b">>({ v: "a", n: { v: "b" } }));
type Swap<A, B> = { a: A; n?: Swap<B, A> };
const swap = <T extends Swap<string, bigint>>(t: T): bigint | undefined => t.n?.a;
console.log(swap<Swap<"a", 1>>({ a: "a", n: { a: 1 } }));
type Each<T> = T extends [infer H, ...infer R] ? { v: H; n: Each<R> } : null;
const fifth = <T extends Each<[1, 2, 3, 4, bigint]>>(t: T): bigint => t.n.n.n.n.v;
console.log(fifth<Each<[1, 2, 3, 4, 5]>>({ v: 1, n: { v: 2, n: { v: 3, n: { v: 4, n: { v: 5, n: null } } } } }));
const json = <T extends Json>(t: T): T => t;
console.log(json({ a: "x", b: ["y", null] }), json<{ [key: string]: string | (string | null)[] }>({ a: "x", b: ["y", null] }));

// Types that grow in two places
type Left<S, T> = { v: S; n?: Left<{ i: S }, T[]>; m?: Right<T, S> };
type Right<S, T> = { v: S; n?: Right<{ i: S }, T[]>; m?: Right<T, S> };
const both = <T extends Right<string, bigint>>(t: T): bigint | undefined => t.m?.v;
console.log(both<Left<"a", bigint>>({ v: "a", m: { v: 1, n: { v: { i: 2 } } } }));
type Maybe<S, T> = { v?: S; n?: Maybe<null | { i: S }, { [key: string]: T }>; m?: Wider<T, S> };
type Wider<S, T> = { v?: S; n?: Wider<null | { i: S }, { [key: string]: T }>; m?: Wider<T, S> };
const maybe = <T extends Wider<string, bigint>>(t: T): bigint | undefined => t.m?.v;
console.log(maybe<Maybe<"a", 3>>({ m: { v: 3 } }));
