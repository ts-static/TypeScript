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
