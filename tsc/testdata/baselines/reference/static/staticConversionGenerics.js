//// [tests/cases/static/staticConversionGenerics.ts] ////

//// [staticConversionGenerics.ts]
// Values reached through the constraint of a type parameter can have undeclared properties.

type X = { x: double };

const o = { x: 1.0, y: "s" };

const toX = <T extends X>(v: T): X => v;
const property = <T extends { a: X }>(v: T) => ({ y: 5.0, ...v.a });
const variable = <T extends { a: X }>(v: T) => { const a = v.a; return { a, b: { ...a } }; };
const shorthand = <T extends { a: X }>({ a }: T): X => a;
const renamed = <T extends { a: { b: X }; list: X[] }>(v: T) => {
    const { a: { b }, list: [first] } = v;
    return { b: { y: 5.0, ...b }, first };
};
const chain = <T extends { a: { b: X } }>(v: T) => v.a.b.x + (v.a?.b.x ?? 0.0);
const result = <T extends () => X>(f: T) => ({ y: 5.0, ...f() });
const nothing = <T extends () => void>(f: T) => f();
const elements = <T extends X[]>(xs: T): void => { for (const v of xs) console.log({ y: 5.0, ...v }); };
const narrowed = <T extends { k: "a"; a: X } | { k: "b" }>(v: T): X | undefined => v.k === "a" ? v.a : undefined;
const kept = <T extends X>(v: T): { inner: T } => ({ inner: v });
const maybe = <T>(v: T, other: T | undefined): T => other ?? v;

console.log(toX(o), property({ a: o }), variable({ a: o }), shorthand({ a: o }), chain({ a: { b: o } }), renamed({ a: { b: o }, list: [o] }));
console.log(result(() => o), match(nothing(() => "s"), (u: undefined) => u), narrowed({ k: "a", a: o }), kept(o), maybe(o, undefined));
elements([o]);

export {};


//// [staticConversionGenerics.js]
// Values reached through the constraint of a type parameter can have undeclared properties.
const o = { x: 1.0, y: "s" };
const toX = (v) => __convert_1(v);
const property = (v) => ({ y: 5.0, ...__convert_1(v.a) });
const variable = (v) => { const a = __convert_1(v.a); return { a, b: { ...a } }; };
const shorthand = ({ a }) => __convert_1(a);
const renamed = (v) => {
    const { a: { b }, list: [first] } = v;
    return { b: { y: 5.0, ...__convert_1(b) }, first: __convert_2(first) };
};
const chain = (v) => v.a.b.x + (v.a?.b.x ?? 0.0);
const result = (f) => ({ y: 5.0, ...__convert_1(f()) });
const nothing = (f) => __convert_3(f());
const elements = (xs) => { for (const v of __convert_4(xs))
    console.log({ y: 5.0, ...v }); };
const narrowed = (v) => v.k === "a" ? __convert_1(v.a) : undefined;
const kept = (v) => ({ inner: v });
const maybe = (v, other) => other ?? v;
console.log(toX(o), property({ a: o }), variable({ a: o }), shorthand({ a: o }), chain({ a: { b: o } }), renamed({ a: { b: o }, list: [o] }));
console.log(result(() => o), (v_1 => ((u) => u)(v_1))(nothing(() => "s")), narrowed({ k: "a", a: o }), kept(o), maybe(o, undefined));
elements([o]);
function __convert_1(v) {
    return { x: v.x };
}
function __convert_2(v) {
    return typeof v === "object" ? __convert_1(v) : v;
}
function __convert_3(v) {
}
function __convert_4(v) {
    return v.map(__convert_1);
}
export {};
