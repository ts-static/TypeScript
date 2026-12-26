// Values that already have the type of an entry `Form<T>[K]` convert to it, and new ones convert to the type of the entries.

// @module: esnext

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
