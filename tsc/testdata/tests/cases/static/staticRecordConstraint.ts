// `T extends {}` accepts only records and dictionaries, as the type `{}` does. `<T>` accepts every value.

type Named = { [key: string]: string };
const forget = <T extends {}>(v: T): {} => v;
const same = <T extends {}>(v: T): T => v;
const names: Named = { a: "x" };
console.log(forget({ a: 1 }), forget<Named>(names), same({ a: 1 }), same<Named>(names), same({}));

// Without the constraint, a literal widens next to a `T` that can be a number.
const isPair = <T extends Data>(v: string | [T, 2], w: string | [bigint, 2.0]): boolean => v === w;
const one: bigint = 1;
console.log(isPair<bigint>([one, 2], [one, 2.0]));
const isThree = <T extends Data>(v: T | undefined): boolean => v === 3;
console.log(isThree(3.0), isThree(3), isThree(4), isThree({ a: 3 }));
const isText = <T extends Data>(v: T, text: string): boolean => v === text;
console.log(isText("a", "a"), isText({ a: "a" }, "a"));

// `{}` as one of several types
const kind = <T extends {} | string | double>(v: T): string => match(v, (s: string) => "text", (d: double) => "number", (r: {}) => "record");
console.log(kind("a"), kind(1), kind(1.5), kind({}), kind({ a: 1 }));

// Optional properties, nested types, and constraints that depend on each other
const withSize = <T extends { size?: double }>(v: T): double => v.size ?? 1.0;
console.log(withSize({}), withSize({ size: 2 }), withSize({ size: 2.5, name: "x" }));
const inner = <T extends { a: {}; f: () => {} }>(v: T): T => v;
console.log(inner({ a: { b: 1 }, f: () => ({}) }).a);
const list = <T extends {}[]>(v: T): T => v;
console.log(list([]), list([{ a: 1 }]));
const second = <U, T extends U>(u: U, t: T): T => t;
console.log(second<{}, { a: 1 }>({}, { a: 1 }), second<string, "a">("b", "a"));
const passed = <T extends { x: 1 }, U extends T>(v: T, w: U): {}[] => [forget(v), forget(w)];
console.log(passed({ x: 1 }, { x: 1 }));
const either = <T extends string | bigint>(v: { a: T }): { a: string | bigint } => v;
console.log(either({ a: "x" }), either({ a: 1 }));

// Type arguments of types
type Box<T extends {}> = { v: T };
type Default<T extends {} = { a: bigint }> = { v: T };
const box: Box<{ a: bigint }> = { v: { a: 1 } };
const byDefault: Default = box;
console.log(byDefault);

// `never` satisfies every constraint.
const none = <T extends {}>(): T[] => [];
console.log(none<never>());
const noBox: Box<never>[] = [];
console.log(noBox);

// The value is a record, so it can be spread, and an empty record is part of every mapped type.
const withY = <T extends {}>(v: T) => ({ ...v, y: 2.0 });
console.log(withY({ x: 1 }), withY({ y: "replaced", x: 1 }), withY({}));
const measured = <T extends { length: bigint }>(v: T) => ({ ...v, unit: "cm" });
console.log(measured({ length: 2, width: 3 }));
type Partially<T> = { [P in keyof T]?: T[P] };
const nothing = <T extends {}>(): Partially<T> => ({});
console.log(nothing<{ a: 1 }>());
const byName = <T extends {}>(v: T): string => match(v, (r: { name: string }) => r.name, rest => "none");
console.log(byName({ name: "x", age: 1 }), byName({ name: 1 }), byName({}));

// After a comparison with `undefined` or `null`, the value can still be of every kind.
const isDefinedThree = <T extends Data>(v: T | undefined): boolean => v !== undefined && v === 3;
console.log(isDefinedThree(3.0), isDefinedThree(3), isDefinedThree(undefined));
const isPresentThree = <T extends Data>(v: T): boolean => v !== undefined && v !== null && v === 3;
console.log(isPresentThree(3.0), isPresentThree(3), isPresentThree(null));
const isSame = <T extends Data>(v: T, w: T): boolean => v !== null && v === w;
console.log(isSame(3.0, 3.0), isSame("a", "a"), isSame({ a: 1 }, { a: 1 }), isSame({ a: 1 }, { a: 2 }));
const describe = <T>(v: T | undefined): string => v !== undefined ? match(v, (s: string) => "text", (r: {}) => "record", rest => "other") : "missing";
console.log(describe("a"), describe({ a: 1 }), describe([1]), describe(1), describe(undefined));
const present = <T>(v: Unmatched<T, undefined | null>): string => match(v, (s: string) => "text", (r: {}) => "record", rest => "other");
console.log(present<string>("a"), present<{ a: bigint }>({ a: 1 }), present<bigint[]>([1]));

// So a default value keeps the type of a value that is there.
const orEmpty = <T>(v: T | undefined) => v ?? {};
const text: string | {} = orEmpty("a");
const record: {} = orEmpty({ a: 1 });
console.log(text, record, orEmpty(undefined));

export {};
