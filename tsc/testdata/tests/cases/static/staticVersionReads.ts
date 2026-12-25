// A property is read from a value of type T. The result has the type that the constraint gives it, for every type argument.

type A = { tag: "a"; q?: { p: { x?: string } } };
type B = { tag: "b"; q: { p: { tag: "a"; x: string } | { tag: "b"; x: string }; t: string } };

const access = <T extends A | B>(v: T) => v.q;
const element = <T extends A | B>(v: T) => v["q"];
const variable = <T extends A | B>(v: T) => {
    const { q } = v;
    return q;
};
const parameter = <T extends A | B>({ q }: T) => q;
const narrowed = <T extends A | B>(v: T | undefined) => v === undefined ? undefined : v.q;
const chain = <T extends { r?: A | B }>(v: T) => v.r?.q;

// The property can be missing.
const none: A = { tag: "a" };
console.log(access(none), element(none), variable(none), parameter(none), narrowed(none), chain({ r: none }), chain({}));

const b: B = { tag: "b", q: { p: { tag: "a", x: "x" }, t: "t" } };
console.log(access(b), element(b), variable(b), parameter(b), narrowed(b), chain({ r: b }));

// Properties that the constraint doesn't declare are dropped.
const more = { tag: "a", q: { p: { x: "x", y: "y" }, z: "z" } } as const;
console.log(access(more), element(more), variable(more), parameter(more), narrowed(more), chain({ r: more }));

// The type argument says which function it is.
type F = (() => string) | (() => bigint);
const read = <T extends { f: () => string } | { f: () => bigint }>(v: T): F => v.f;
const call = (f: F) => match(f, (g: () => string) => `string ${g()}`, (g: () => bigint) => `bigint ${g()}`);
console.log(call(read({ f: () => "s" })), call(read({ f: () => 1 })));

export {};
