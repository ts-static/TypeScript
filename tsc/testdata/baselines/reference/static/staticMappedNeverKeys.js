//// [tests/cases/static/staticMappedNeverKeys.ts] ////

//// [staticMappedNeverKeys.ts]
// Values that already have the type of an entry `Form<T>[K]` convert to it, and new ones convert to the type of the entries.


export {};

type Field<X> = { value: X; touched: boolean };
type Form<T> = { [P in keyof T]: Field<T[P]> };
type Wide<T> = { [P in keyof T]: { value: T[P]; touched: boolean; extra: bigint } };
type Same<T> = { [P in keyof T]: T[P] };
type Required<T> = { [P in keyof T]-?: T[P] };
type Optional<T> = { [P in keyof T]?: T[P] };
type Sizes = { small: double; large: double };
type Person = { name: string; age: bigint };
const form: Form<Person> = { name: { value: "Ann", touched: true }, age: { value: 3, touched: false } };
const wide: Wide<Person> = { name: { value: "Bob", touched: true, extra: 1 }, age: { value: 4, touched: false, extra: 2 } };
const sizes: Sizes = { small: 1, large: 2 };

// Reads, and passing on what was read
const read = <T, K extends keyof T>(form: Form<T>, key: K): Form<T>[K] => form[key];
const passOn = <T, K extends keyof T>(form: Form<T>, key: K): Form<T>[K] => read(form, key);
const smaller = <T, K extends keyof T, L extends K>(entry: Form<T>[L]): Form<T>[K] => entry;
const orElse = <T, K extends keyof T>(form: Form<T>, key: K, other: Form<T>[K]): Form<T>[K] => form[key] ?? other;
const checked = <T, K extends keyof T>(form: Form<T>, key: K, other: Form<T>[K]): Form<T>[K] => {
    const entry = form[key];
    return entry !== undefined ? entry : other;
};
const argument = <T, K extends keyof T>(form: Form<T>, key: K, show: (entry: Form<T>[K]) => string): string => show(form[key]);
const asEntry = <T, K extends keyof T>(entry: Form<T>[K]): Field<T[K]> | undefined => entry;
console.log("read", read(form, "name"), passOn(form, "age"), smaller<Person, "name" | "age", "age">(form.age));
console.log("passed", orElse(form, "age", form.age), checked(form, "name", form.name), argument(form, "age", entry => `${entry.value}`), asEntry<Person, "age">(form.age));

// Inside of other types
const inRecord = <T, K extends keyof T>(entry: Form<T>[K]): { entry: Form<T>[K]; list: Form<T>[K][] } => ({ entry, list: [entry] });
const list = <T, K extends keyof T>(form: Form<T>, keys: K[]): Form<T>[K][] => keys.map(key => form[key]);
const orText = <T, K extends keyof T>(form: Form<T>, key: K, found: boolean): Form<T>[K] | string => found ? form[key] : "none";
const widened = <T, K extends keyof T>(entry: Form<T>[K] | undefined): Form<T>[K] | string | undefined => entry;
const byName = <T, K extends keyof T>(key: K, entry: Form<T>[K]): { [name: string]: Form<T>[K] } => ({ [key]: entry });
console.log("inside", inRecord<Person, "age">(form.age), list(form, ["name", "age"]), list(form, []));
console.log("unions", orText(form, "age", true), orText(form, "age", false), widened<Person, "age">(form.age), byName<Person, "age">("age", form.age));

// The entries of another mapped type lose what the target doesn't declare.
const narrowed = <T, K extends keyof T>(wide: Wide<T>, key: K): Form<T>[K] => wide[key];
const narrowedText = <T, K extends keyof T>(entry: Wide<T>[K] | string): Form<T>[K] | string => entry;
console.log("other", narrowed(wide, "name"), narrowedText<Person, "age">(wide.age), narrowedText<Person, "age">("text"));

// Other names for the same type
const same = <T, K extends keyof T>(value: T, key: K): Same<T>[K] => value[key];
const sameForm = <T, K extends keyof T>(form: Form<T>, key: K): Same<Form<T>>[K] => form[key];
const fromSame = <T, K extends keyof T>(form: Same<Form<T>>, key: K): Form<T>[K] => form[key];
const picked = <K extends keyof Sizes>(key: K): { [P in K]: Sizes[P] }[K] => sizes[key];
console.log("same", same(sizes, "small"), sameForm(form, "age"), fromSame(form, "age"), picked("large"));

// With `?` and `-?`
const optional = <T, K extends keyof T>(values: Optional<T>, key: K): Optional<T>[K] => values[key];
const toOptional = <T, K extends keyof T>(value: T, key: K): Optional<T>[K] => value[key];
const toNullable = <T, K extends keyof T>(value: T, key: K): { [P in keyof T]: T[P] | null }[K] => value[key];
const required = <T, K extends keyof T>(values: Required<T>, key: K): Required<T>[K] => values[key];
const some = <K extends keyof Sizes>(values: { [P in K]?: double }, key: K): { [P in K]?: double }[K] => values[key];
console.log("optional", optional<Sizes, "small">({}, "small"), toOptional(sizes, "small"), toNullable(sizes, "small"), required(sizes, "large"), some({ small: 3 }, "small"));

// With `as`
const renamed = <K extends keyof Sizes>(values: { [P in K as `x_${P}`]: double }, key: `x_${K}`): { [P in K as `x_${P}`]: double }[`x_${K}`] => values[key];
console.log("renamed", renamed<"small">({ x_small: 1 }, "x_small"));

// New values, with the type that the errors in staticMappedNeverKeysErrors suggest
const zero = <K extends "a" | "b">(keys: K[]): double => 0.0;
const box = <T, K extends keyof T>(value: T, key: K): { v: T[K] } => ({ v: value[key] });
const all = <T, K extends keyof T>(value: T, keys: K[]): T[K][] => keys.map(key => value[key]);
const field = <T, K extends keyof T>(value: T, key: K): Field<T[K]> => ({ value: value[key], touched: false });
const orDefault = <T, K extends keyof T>(form: Form<T>, value: T, key: K): Field<T[K]> => form[key] ?? { value: value[key], touched: false };
const orNothing = <K extends "a" | "b">(): double | undefined => undefined;
console.log("new", zero([]), box(sizes, "small"), all(sizes, ["small", "large"]), all(sizes, []), field(sizes, "large"), orNothing());
console.log("default", orDefault<Person, "age">(form, { name: "Eve", age: 5 }, "age"));

// Known keys
const known = <K extends string>(): { [P in K | "a"]: double }["a"] => 0;
const knownOptional = <K extends string>(): { [P in K | "a"]?: double }["a"] => 0.0;
const knownMissing = <K extends string>(): { [P in K | "a"]?: double }["a"] => undefined;
const knownUnion = <K extends string>(): { [P in K | "a"]: bigint | double }["a"] => 0;
const knownDouble = <K extends string>(): { [P in K | "a"]: bigint | double }["a"] => 0.5;
const knownList = <K extends string>(): ({ [P in K | "a"]?: double }["a"] | string)[] => [1, 1.5, "x", undefined];
const setKnown = <K extends keyof Person>(key: K, entry: Form<Person>[K]): Form<Person>[K] => entry;
console.log("known", known(), knownOptional(), knownMissing(), knownUnion(), knownDouble(), knownList());
console.log("call", setKnown("age", { value: 7, touched: true }));

// Comparisons, operators and `match`
const isOne = <K extends "a" | "b">(values: { [P in K]: double }, key: K): boolean => values[key] === 1.0;
const next = <K extends "a" | "b">(value: { [P in K]: double }[K]): double => value + 1.0;
const kind = <K extends "a" | "b">(value: { [P in K]: double | string }[K]): string => match(value, (s: string) => s, (d: double) => "a double");
console.log("compared", isOne({ a: 1 }, "a"), next<"a">(1), kind<"a">("text"), kind<"a">(1.5));

// Known keys of a mapped type over `keyof T`: `T` can be `never` too. Reads have the type of the content.
type Named = { name: string };
type Flags<T> = { [P in keyof T]: boolean };
const readName = <T extends Named>(form: Form<T>): Field<T["name"]> => form["name"];
const readProperty = <T extends Named>(form: Form<T>): Field<T["name"]> => form.name;
const readFlag = <T extends Named>(flags: Flags<T>): boolean => flags.name;
const keepName = <T extends Named>(entry: Form<T>["name"]): Form<T>["name"] => entry;
const nameOrText = <T extends Named>(entry: Form<T>["name"]): Form<T>["name"] | string | undefined => entry;
const listNames = <T extends Named>(entries: Form<T>["name"][]): { entries: Form<T>["name"][] } => ({ entries });
const sameName = <T extends Named>(value: T["name"]): Same<T>["name"] => value;
const narrowedName = <T extends Named>(entry: Wide<T>["name"]): Form<T>["name"] => entry;
const contentOf = <T extends Named>(entry: Form<T>["name"]): Field<T["name"]> => entry;
const asString = <T extends Named>(entry: Form<T>["name"]): string => entry.value;
const newFlag = <T extends Named>(list: T[]): boolean => true;
console.log("names", readName(form), readProperty(form), readFlag<Named>({ name: true }), keepName<Person>(form.name), nameOrText<Person>(form.name));
console.log("more", listNames<Person>([form.name]), sameName<Person>("Ann"), narrowedName<Person>(wide.name), contentOf<Person>(form.name), asString<Person>(form.name), newFlag([]));

// A mapped type over another one with a known key is never `never`.
const nested = <K extends string>(): Flags<{ [P in K | "a"]: double }>["a"] => true;
console.log("nested", nested());


//// [staticMappedNeverKeys.js]
// Values that already have the type of an entry `Form<T>[K]` convert to it, and new ones convert to the type of the entries.
const form = { name: { value: "Ann", touched: true }, age: { value: 3n, touched: false } };
const wide = { name: { value: "Bob", touched: true, extra: 1n }, age: { value: 4n, touched: false, extra: 2n } };
const sizes = { small: 1, large: 2 };
// Reads, and passing on what was read
const read = (form, key) => __get_1(form, key);
const passOn = (form, key) => read(form, key);
const smaller = (entry) => entry;
const orElse = (form, key, other) => __get_1(form, key) ?? other;
const checked = (form, key, other) => {
    const entry = __get_1(form, key);
    return entry !== undefined ? entry : other;
};
const argument = (form, key, show) => show(__get_1(form, key));
const asEntry = (entry) => __convert_1(entry);
console.log("read", read(form, "name"), passOn(form, "age"), smaller(form.age));
console.log("passed", orElse(form, "age", form.age), checked(form, "name", form.name), argument(form, "age", entry => `${entry.value}`), asEntry(form.age));
// Inside of other types
const inRecord = (entry) => ({ entry, list: [entry] });
const list = (form, keys) => keys.map(key => __get_1(form, key));
const orText = (form, key, found) => found ? __get_1(form, key) : "none";
const widened = (entry) => entry;
const byName = (key, entry) => ({ [key]: entry });
console.log("inside", inRecord(form.age), list(form, ["name", "age"]), list(form, []));
console.log("unions", orText(form, "age", true), orText(form, "age", false), widened(form.age), byName("age", form.age));
// The entries of another mapped type lose what the target doesn't declare.
const narrowed = (wide, key) => __convert_3(__get_1(wide, key));
const narrowedText = (entry) => __convert_4(entry);
console.log("other", narrowed(wide, "name"), narrowedText(wide.age), narrowedText("text"));
// Other names for the same type
const same = (value, key) => __get_1(value, key);
const sameForm = (form, key) => __get_1(form, key);
const fromSame = (form, key) => __get_1(form, key);
const picked = (key) => sizes[key];
console.log("same", same(sizes, "small"), sameForm(form, "age"), fromSame(form, "age"), picked("large"));
// With `?` and `-?`
const optional = (values, key) => __get_1(values, key);
const toOptional = (value, key) => __get_1(value, key);
const toNullable = (value, key) => __get_1(value, key);
const required = (values, key) => __get_1(values, key);
const some = (values, key) => __get_1(values, key);
console.log("optional", optional({}, "small"), toOptional(sizes, "small"), toNullable(sizes, "small"), required(sizes, "large"), some({ small: 3 }, "small"));
// With `as`
const renamed = (values, key) => __get_1(values, key);
console.log("renamed", renamed({ x_small: 1 }, "x_small"));
// New values, with the type that the errors in staticMappedNeverKeysErrors suggest
const zero = (keys) => 0.0;
const box = (value, key) => ({ v: __get_1(value, key) });
const all = (value, keys) => keys.map(key => __get_1(value, key));
const field = (value, key) => ({ value: __get_1(value, key), touched: false });
const orDefault = (form, value, key) => __convert_6(__get_1(form, key)) ?? { value: __get_1(value, key), touched: false };
const orNothing = () => undefined;
console.log("new", zero([]), box(sizes, "small"), all(sizes, ["small", "large"]), all(sizes, []), field(sizes, "large"), orNothing());
console.log("default", orDefault(form, { name: "Eve", age: 5n }, "age"));
// Known keys
const known = () => 0;
const knownOptional = () => 0.0;
const knownMissing = () => undefined;
const knownUnion = () => 0n;
const knownDouble = () => 0.5;
const knownList = () => [1, 1.5, "x", undefined];
const setKnown = (key, entry) => entry;
console.log("known", known(), knownOptional(), knownMissing(), knownUnion(), knownDouble(), knownList());
console.log("call", setKnown("age", { value: 7n, touched: true }));
// Comparisons, operators and `match`
const isOne = (values, key) => __get_1(values, key) === 1.0;
const next = (value) => value + 1.0;
const kind = (value) => typeof value === "string" ? ((s) => s)(value) : ((d) => "a double")(value);
console.log("compared", isOne({ a: 1 }, "a"), next(1), kind("text"), kind(1.5));
const readName = (form) => __convert_8(__get_1(form, "name"));
const readProperty = (form) => __convert_9(__get_1(form, "name"));
const readFlag = (flags) => __get_1(flags, "name");
const keepName = (entry) => entry;
const nameOrText = (entry) => entry;
const listNames = (entries) => ({ entries });
const sameName = (value) => value;
const narrowedName = (entry) => __convert_3(entry);
const contentOf = (entry) => entry;
const asString = (entry) => entry.value;
const newFlag = (list) => true;
console.log("names", readName(form), readProperty(form), readFlag({ name: true }), keepName(form.name), nameOrText(form.name));
console.log("more", listNames([form.name]), sameName("Ann"), narrowedName(wide.name), contentOf(form.name), asString(form.name), newFlag([]));
// A mapped type over another one with a known key is never `never`.
const nested = () => true;
console.log("nested", nested());
function __get_1(v, name) {
    const p = v?.[name];
    return p === void 0 || Object.hasOwn(v, name) || Object.getPrototypeOf(v) !== Object.prototype ? p : void 0;
}
function __convert_1(v) {
    return typeof v === "object" ? __convert_2(v) : v;
}
function __convert_2(v) {
    return { value: v.value, touched: v.touched };
}
function __convert_3(v) {
    return { value: v.value, touched: v.touched };
}
function __convert_4(v) {
    return typeof v === "object" ? __convert_5(v) : v;
}
function __convert_5(v) {
    return { value: v.value, touched: v.touched };
}
function __convert_6(v) {
    return typeof v === "object" ? __convert_7(v) : v;
}
function __convert_7(v) {
    return { value: v.value, touched: v.touched };
}
function __convert_8(v) {
    return { value: v.value, touched: v.touched };
}
function __convert_9(v) {
    return { value: v.value, touched: v.touched };
}
export {};
