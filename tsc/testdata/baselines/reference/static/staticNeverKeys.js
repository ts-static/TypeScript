//// [tests/cases/static/staticNeverKeys.ts] ////

//// [staticNeverKeys.ts]
// `never` is an ordinary type argument. Only values that already have the type `Sizes[K]` convert to it, and types that have values
// for `never` too accept new ones.


export {};

type Sizes = { small: double; large: double };
type SmallKey = "small";
const sizes: Sizes = { small: 1, large: 2 };

// Values that have the type
const read = <K extends keyof Sizes>(key: K): Sizes[K] => sizes[key];
const inRecord = <K extends keyof Sizes>(key: K): { value: Sizes[K]; list: Sizes[K][]; pair: [Sizes[K], string] } =>
    ({ value: sizes[key], list: [sizes[key]], pair: [sizes[key], "x"] });
const orText = <K extends keyof Sizes>(key: K, found: boolean): Sizes[K] | string => found ? sizes[key] : "none";
const inDictionary = <K extends keyof Sizes>(key: K): { [name: string]: Sizes[K] } => ({ [key]: sizes[key] });
const all = <K extends keyof Sizes>(keys: K[]): Sizes[K][] => keys.map(key => sizes[key]);
const ofElement = <I extends 0 | 1>(value: [double, double][I]): [double, double][I] => value;
const passOn = <K extends keyof Sizes>(key: K, show: (size: Sizes[K]) => string): string => show(read(key));
const smaller = <K extends keyof Sizes, L extends K>(size: Sizes[L]): Sizes[K] => size;
console.log("read", read("small"), inRecord("large"), orText("small", true), orText("small", false), inDictionary("large"));
console.log("more", all(["small", "large"]), all([]), ofElement<0>(2.5), passOn("small", size => `${size + 0.5}`), smaller<"small" | "large", "small">(1.5));

// Comparisons, operators and conversions of a read
const isOne = <K extends keyof Sizes>(key: K): boolean => sizes[key] === 1.0;
const isTwo = <K extends keyof Sizes>(key: K): boolean => sizes[key] === 2;
const next = <K extends keyof Sizes>(key: K): double => sizes[key] + 1;
const describe = <K extends keyof Sizes>(size: Sizes[K]): string => match(size, (n: 1.0) => "one", (n: double) => "other");
console.log("compared", isOne("small"), isOne("large"), isTwo("large"), next("small"), describe<"small">(1.0), describe<"small">(3.0));

// Calls with a known key
const set = <K extends keyof Sizes>(old: Sizes, key: K, size: Sizes[K]): { [name: string]: double } => ({ ...old, [key]: size });
console.log("set", set(sizes, "small", 0.5), set(sizes, "small", 3), set<SmallKey>(sizes, "small", 4));

// A new value needs the type of the properties.
const saved = <K extends keyof Sizes>(values: { [P in K]?: double }, key: K): double => values[key] ?? 1.0;
console.log("saved", saved({}, "small"), saved({ large: 2.5 }, "large"));

// Without known keys, `Entries[K]` is `double | undefined` for every `K`, so it has values for `never`.
type Entries = { [name: string]: double };
const entry = <K extends string>(keys: K[]): Entries[K] => 0;
const ofNoKey: double | undefined = entry([]);
console.log("entry", ofNoKey, entry(["a"]));

// These types have values for `never` too.
const none = <T>(): T[] => [];
const listOfNone = <T>(): { list: T[] } => ({ list: [] });
const orNone = <T>(): T | "none" => "none";
const fixed = <T>(): double => 0;
const absent = <T>(): { value?: T } => ({});
const noEntries = <T>(): { [name: string]: T } => ({});
const template = <T extends string>(): `x${T}` | "x" => "x";
const optionalKeys = <K extends string>(): { [P in K]?: double } => ({});
const later = <T>(): ((value: T) => string) => value => "called";
const noList: never[] = none<never>();
const noRecord: { list: never[] } = listOfNone<never>();
const text: "none" = orNone<never>();
console.log("never", noList, noRecord, text, fixed<never>(), absent<never>(), noEntries<never>(), template<never>(), optionalKeys<never>());
console.log("function", match(later<never>(), (f: (value: never) => string) => "a function"));

// Results of functions that never return
const fail = (message: string): never => { throw message; };
const known = (use: boolean): double => use ? 1 : fail("unknown");
console.log("fail", known(true));


//// [staticNeverKeys.js]
// `never` is an ordinary type argument. Only values that already have the type `Sizes[K]` convert to it, and types that have values
// for `never` too accept new ones.
const sizes = { small: 1, large: 2 };
// Values that have the type
const read = (key) => sizes[key];
const inRecord = (key) => ({ value: sizes[key], list: [sizes[key]], pair: [sizes[key], "x"] });
const orText = (key, found) => found ? sizes[key] : "none";
const inDictionary = (key) => ({ [key]: sizes[key] });
const all = (keys) => keys.map(key => sizes[key]);
const ofElement = (value) => value;
const passOn = (key, show) => show(read(key));
const smaller = (size) => size;
console.log("read", read("small"), inRecord("large"), orText("small", true), orText("small", false), inDictionary("large"));
console.log("more", all(["small", "large"]), all([]), ofElement(2.5), passOn("small", size => `${size + 0.5}`), smaller(1.5));
// Comparisons, operators and conversions of a read
const isOne = (key) => sizes[key] === 1.0;
const isTwo = (key) => sizes[key] === 2;
const next = (key) => sizes[key] + 1;
const describe = (size) => size === 1 ? ((n) => "one")(size) : ((n) => "other")(size);
console.log("compared", isOne("small"), isOne("large"), isTwo("large"), next("small"), describe(1.0), describe(3.0));
// Calls with a known key
const set = (old, key, size) => ({ ...old, [key]: size });
console.log("set", set(sizes, "small", 0.5), set(sizes, "small", 3), set(sizes, "small", 4));
// A new value needs the type of the properties.
const saved = (values, key) => __get_1(values, key) ?? 1.0;
console.log("saved", saved({}, "small"), saved({ large: 2.5 }, "large"));
const entry = (keys) => 0;
const ofNoKey = entry([]);
console.log("entry", ofNoKey, entry(["a"]));
// These types have values for `never` too.
const none = () => [];
const listOfNone = () => ({ list: [] });
const orNone = () => "none";
const fixed = () => 0;
const absent = () => ({});
const noEntries = () => ({});
const template = () => "x";
const optionalKeys = () => ({});
const later = () => value => "called";
const noList = none();
const noRecord = listOfNone();
const text = orNone();
console.log("never", noList, noRecord, text, fixed(), absent(), noEntries(), template(), optionalKeys());
console.log("function", (v_1 => ((f) => "a function")(v_1))(later()));
// Results of functions that never return
const fail = (message) => { throw message; };
const known = (use) => use ? 1 : fail("unknown");
console.log("fail", known(true));
function __get_1(v, name) {
    const p = v?.[name];
    return p === void 0 || Object.hasOwn(v, name) || Object.getPrototypeOf(v) !== Object.prototype ? p : void 0;
}
export {};
