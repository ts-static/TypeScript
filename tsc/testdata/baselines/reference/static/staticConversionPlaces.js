//// [tests/cases/static/staticConversionPlaces.ts] ////

//// [staticConversionPlaces.ts]
// Every place where a value meets an expected type converts it, and so do the places where TypeScript only
// forgets properties.

interface X { x: double; }

const o = { x: 1.0, y: "s" };
const p: X = o;

// Arguments, also after a spread, in a rest parameter, and with an explicit type argument.
const show = (v: X, ...rest: X[]): void => console.log(v, rest);
const pair = [o, o] as const;
const many = [o, o];
show(o);
show(o, o, ...many, o);
show(...pair);
const identity = <T>(v: T): T => v;
const first = <T>(a: T, b: T): T => a;
console.log(identity<X>(o), identity(o), first(o, p));

// Results, declared or inferred, and default values.
const declared = (): X => o;
function statement(flag: boolean): X {
    if (flag) return o;
    return p;
}
const inferred = (flag: boolean) => {
    if (flag) return o;
    return p;
};
const withDefault = (v: X = o): X => v;
console.log(declared(), statement(true), inferred(true), withDefault());

// Properties and spreads.
const holder: { a: X; b: X } = { a: o, b: { ...o } };
const computed: { [key: string]: X } = { ["k"]: o, z: o };
const spread = { y: 5.0, ...p };
const viaResult = { y: 5.0, ...declared() };
console.log(holder, computed, spread, viaResult);

// Array elements, including spread arrays and tuples.
const mixed = [o, p];
const spreadArray = [p, ...many];
const xs: X[] = many;
const nested: X[][] = [many];
const tuple: [X, double, ...X[]] = [o, 1.0, o];
const fromTuple: X[] = pair;
const partTuple: [{ y: string }, X] = pair;
console.log(mixed, spreadArray, xs, nested, tuple, fromTuple, partTuple);
for (const v of [o, p]) console.log(v);

// Conditional expressions and logical operators.
const choose = (flag: boolean, maybe: { x: double; y: string } | undefined, other: { x: double; y: string } | "") => {
    const conditional = flag ? o : p;
    const nullish = maybe ?? p;
    const or = other || p;
    const and: X | false = flag && o;
    console.log(conditional, nullish, or, and);
};
choose(true, o, o);
choose(true, undefined, "");

// Destructuring, with a default that has fewer properties.
const { a = p }: { a?: X } = { a: o };
const partial = (v: { b?: { x: double; y: string } }) => {
    const { b = p } = v;
    const converted: X = b;
    return { y: 5.0, ...converted };
};
const longer = { x: 2.0, y: "d", z: true };
const inner = ({ c = longer }: { c?: { x: double; y: string } }) => c;
const pick = ({ c = longer }: { c?: { x: double; y: string } }): X => c;
console.log(a, partial({ b: o }), partial({}), pick({ c: o }), inner({}));

// Dictionaries. Reading by a computed name can reach a declared property.
interface Named { [key: string]: X; special: { x: double; y: string }; }
const named: Named = { special: o, other: p };
const read = (key: string): X | undefined => named[key];
const plain: { [key: string]: X } = named;
const empty: { x?: X } = computed;
console.log(read("special"), named.special, plain, empty);

export {};


//// [staticConversionPlaces.js]
// Every place where a value meets an expected type converts it, and so do the places where TypeScript only
// forgets properties.
const o = { x: 1.0, y: "s" };
const p = __convert_1(o);
// Arguments, also after a spread, in a rest parameter, and with an explicit type argument.
const show = (v, ...rest) => console.log(v, rest);
const pair = [o, o];
const many = [o, o];
show(__convert_1(o));
show(__convert_1(o), __convert_1(o), ...__convert_2(many), __convert_1(o));
show(...__convert_3(pair));
const identity = (v) => v;
const first = (a, b) => a;
console.log(identity(__convert_1(o)), identity(o), first(__convert_1(o), p));
// Results, declared or inferred, and default values.
const declared = () => __convert_1(o);
function statement(flag) {
    if (flag)
        return __convert_1(o);
    return p;
}
const inferred = (flag) => {
    if (flag)
        return __convert_1(o);
    return p;
};
const withDefault = (v = __convert_1(o)) => v;
console.log(declared(), statement(true), inferred(true), withDefault());
// Properties and spreads.
const holder = __convert_4({ a: o, b: { ...o } });
const computed = __convert_6({ ["k"]: o, z: o });
const spread = { y: 5.0, ...p };
const viaResult = { y: 5.0, ...declared() };
console.log(holder, computed, spread, viaResult);
// Array elements, including spread arrays and tuples.
const mixed = [__convert_1(o), p];
const spreadArray = [p, ...__convert_2(many)];
const xs = __convert_2(many);
const nested = __convert_7([many]);
const tuple = __convert_8([o, 1.0, o]);
const fromTuple = __convert_9(pair);
const partTuple = __convert_10(pair);
console.log(mixed, spreadArray, xs, nested, tuple, fromTuple, partTuple);
for (const v of [__convert_1(o), p])
    console.log(v);
// Conditional expressions and logical operators.
const choose = (flag, maybe, other) => {
    const conditional = flag ? __convert_1(o) : p;
    const nullish = __convert_12(maybe) ?? p;
    const or = __convert_14(other) || p;
    const and = __convert_16(flag && o);
    console.log(conditional, nullish, or, and);
};
choose(true, o, o);
choose(true, undefined, "");
// Destructuring, with a default that has fewer properties.
const { a = p } = __convert_17({ a: o });
const partial = (v) => {
    const { b = p } = v;
    const converted = __convert_18(b);
    return { y: 5.0, ...converted };
};
const longer = { x: 2.0, y: "d", z: true };
const inner = ({ c = __convert_19(longer) }) => c;
const pick = ({ c = __convert_20(longer) }) => __convert_21(c);
console.log(a, partial({ b: o }), partial({}), pick({ c: o }), inner({}));
const named = { special: o, other: p };
const read = (key) => __convert_22(__get_1(named, key));
const plain = __convert_24(named);
const empty = __convert_25(computed);
console.log(read("special"), named.special, plain, empty);
function __convert_1(v) {
    return { x: v.x };
}
function __convert_2(v) {
    return v.map(__convert_1);
}
function __convert_3(v) {
    return v.map((e, i) => i === 0 ? __convert_1(e) : i === 1 ? __convert_1(e) : e);
}
function __convert_4(v) {
    return { a: __convert_1(v.a), b: __convert_5(v.b) };
}
function __convert_5(v) {
    return { x: v.x };
}
function __convert_6(v) {
    return Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "k" ? __convert_1(e) : k === "z" ? __convert_1(e) : e]));
}
function __convert_7(v) {
    return v.map(__convert_2);
}
function __convert_8(v) {
    return v.map((e, i) => i === 0 ? __convert_1(e) : i === 2 ? __convert_1(e) : e);
}
function __convert_9(v) {
    return v.map((e, i) => i === 0 ? __convert_1(e) : i === 1 ? __convert_1(e) : e);
}
function __convert_10(v) {
    return v.map((e, i) => i === 0 ? __convert_11(e) : i === 1 ? __convert_1(e) : e);
}
function __convert_11(v) {
    return { y: v.y };
}
function __convert_12(v) {
    return typeof v === "object" ? __convert_13(v) : v;
}
function __convert_13(v) {
    return { x: v.x };
}
function __convert_14(v) {
    return typeof v === "object" ? __convert_15(v) : v;
}
function __convert_15(v) {
    return { x: v.x };
}
function __convert_16(v) {
    return typeof v === "object" ? __convert_1(v) : v;
}
function __convert_17(v) {
    return { a: __convert_1(v.a) };
}
function __convert_18(v) {
    return { x: v.x };
}
function __convert_19(v) {
    return { x: v.x, y: v.y };
}
function __convert_20(v) {
    return { x: v.x, y: v.y };
}
function __convert_21(v) {
    return { x: v.x };
}
function __get_1(v, name) {
    const p = v?.[name];
    return p === void 0 || Object.hasOwn(v, name) || Object.getPrototypeOf(v) !== Object.prototype ? p : void 0;
}
function __convert_22(v) {
    return typeof v === "object" ? __convert_23(v) : v;
}
function __convert_23(v) {
    return { x: v.x };
}
function __convert_24(v) {
    return Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "special" ? __convert_23(e) : e]));
}
function __convert_25(v) {
    return { ...(Object.hasOwn(v, "x") && { x: v.x }) };
}
export {};
