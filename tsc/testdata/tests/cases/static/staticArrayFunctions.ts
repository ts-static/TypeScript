// A callback sees only the arguments that its type mentions, although JavaScript also passes the index and the array.

// @module: esnext

export {};

const xs: double[] = [1.5, 2.5, 3.5];
const names = ["a", "b", "c"];

// Calls
console.log(xs.map(x => x * 2.0), names.map(n => n.toUpperCase()), xs.map(_ => ({ x: 1 })));
console.log(xs.filter(x => x > 2.0), xs.filter(_ => false), names.filter(n => n !== "b"));
console.log(names.join(", "), names.join(""), ["a"].join("-"), [].join("-"));
const none: string[] = [];
console.log(none.map(n => n), none.filter(_ => true), none.join("-") === "");
console.log(xs.map((x): double | string => x > 2.0 ? x : "small"));
console.log(xs.map((_): void => {}).map(nothing => match(nothing, (u: undefined) => u)));
console.log(xs.map(x => [x]).map(([x]) => x));

// Tuples and literals
const pair: [double, string] = [1.5, "a"];
console.log(pair.map(v => match(v, (d: double) => "double", (s: string) => "string")), pair.filter(v => v !== "a"));
const sizes: ("small" | "large")[] = ["small", "large"];
console.log(sizes.join("+"), (["a", "b"] as const).join("+"));

// Further parameters of a callback are never passed.
const optional = (v: double, s?: string): string => match(s, (_: undefined) => "none", (s: string) => "wrong " + s);
const withDefault = (v: double, s: string = "default"): string => s;
const rest = (...values: double[]): bigint => values.length;
const destructured = (...[v, s = "default"]: [double, string?]): string => s;
console.log(xs.map(optional), xs.map(withDefault), xs.map(rest), xs.map(destructured));
console.log(xs.filter((v, s: string = "default") => s === "default"));
const converted: (v: double) => string = optional;
console.log(xs.map(converted));
const genericRest = <A extends readonly double[]>(...values: A): A => values;
console.log(xs.map(genericRest), xs.map(genericRest<[double]>));
const byConstraint = <F extends (v: double) => string>(f: F): string[] => xs.map(f);
console.log(byConstraint(optional), byConstraint(withDefault));

// Results and arguments have exactly the properties of their types.
const points = [{ x: 1.5, y: "a" }, { x: 2.5, y: "b" }];
const getX = (p: { x: double }) => p;
console.log(points.map(getX), points.map<{ y: string }>(p => p));
console.log(points.filter((p: { x: double }) => p.x > 2.0));

// Generic code
const mapAll = <T, R>(values: T[], f: (v: T) => R): R[] => values.map(f);
const identity = <T,>(v: T): T => v;
console.log(mapAll(xs, x => `${x}`), mapAll(points, getX), xs.map(identity));
const present = <T,>(values: (T | undefined)[]): (T | undefined)[] => values.filter(v => v !== undefined);
console.log(present(["a", undefined, "b"]));
const joined = <T extends string>(values: T[]): string => values.join("/");
console.log(joined(sizes));

// Functions in the result have labels.
const functions = xs.map((x): (() => string) | (() => double) => match(x > 2.0, (_: true) => () => x, (_: false) => () => "small"));
console.log(functions.map(f => match(f, (f: () => string) => "string " + f(), (f: () => double) => `double ${f()}`)));

// Reading a method binds it, also if it is generic.
const { map, filter: { }, filter } = xs;
console.log(map(x => x * 2.0), map(x => `${x}`), filter(x => x > 2.0));
console.log(map(optional), map(genericRest));
const read = xs.map;
const stored: <R>(f: (value: double) => R) => R[] = read;
const special: (f: (value: double) => string) => string[] = xs.map;
console.log(read(x => x), stored(x => [x]), special(optional));
const all = { map: names.map, filter: names.filter };
console.log(all.map(n => n + "!"), all.filter(n => n === "a"));
const maybe = (values?: string[]) => values?.map(n => n.toUpperCase());
console.log(maybe(names), maybe());

// A function in a record isn't a method.
type Filters = double[] | { filter: (f: (v: double) => boolean) => double[] };
const callFilter = (v: Filters) => v.filter(x => x > 2.0);
const readFilter = ({ filter }: Filters) => filter(x => x > 2.0);
const record = { filter: (f: (v: double) => boolean) => f(5.5) ? [5.5] : [] };
console.log(callFilter(xs), callFilter(record), readFilter(xs), readFilter(record));

// The function of the record declares fewer properties than the array has, and each callback sees only `x`.
type Point = { x: double; y: string };
type Taking = Point[] | { filter: (f: (v: { x: double }) => boolean) => Point[] };
const taking = (v: Taking) => v.filter((p: { x: double }) => { console.log(p); return p.x > 2.0; });
console.log(taking(points), taking({ filter: (f: (v: { x: double }) => boolean) => f({ x: 3.5 }) ? points : [] }));

// A callback for a union of arrays accepts the elements of each, and converts them to the type that it declares.
const lengths = (v: string[] | double[]) => v.map(e => match(e, (text: string) => text.length, _ => 0));
console.log(lengths(["a", "bc"]), lengths([1.5]));
type Sized = { x: double; size: double };
const either = (b: boolean, sized: Sized[]) => (b ? points : sized);
console.log(either(true, []).map(v => v), either(false, [{ x: 1.5, size: 2.5 }]).map(v => v));
console.log(either(false, [{ x: 1.5, size: 2.5 }]).map((v: { x: double }) => v), either(true, []).filter(({ x }) => x > 2.0));
const orNone = (names?: string[]) => (names ?? []).map(n => n + "!");
console.log(orNone(names), orNone());
