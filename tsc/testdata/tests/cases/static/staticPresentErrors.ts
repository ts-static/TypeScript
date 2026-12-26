// `T & {}` accepts only records and dictionaries, and a `T` after a comparison with `undefined` or `null` is an `Unmatched`.

// @module: esnext

export {};

const present = <T>(v: T | undefined, other: T & {}): T & {} => v ?? other;
const orRecord = <T extends {}>(v: T | undefined, other: T & {}): T & {} => v ?? other;
present<string>(undefined, "none");
present<string[]>(undefined, ["none"]);
present<() => string>(undefined, () => "none");
present(undefined, "none");
present<string | { a: 1 }>(undefined, "none");
orRecord<string>(undefined, "none");

// In other places
type Records<T> = T & {};
const text: Records<string> = "x";
const list: Records<string[]> = ["x"];
const error: Records<Error> = new Error("x");
const union: Records<string | { a: 1 }> = "x";
const inRecord: { v: Records<double> } = { v: 1.5 };

// What may not be a record
const a1 = <T>(v: T): T & {} => v;
const a2 = <T extends string>(v: T): T & {} => v;
const a3 = <T extends string | {}>(v: T): T & {} => v;
const a4 = <T extends string | {}>(v: T): (T & {})[] => [v];
const a5 = <T>(v: T | undefined): T & {} | null => v !== undefined && v !== null ? v : null;
const a6 = <T>(v: T): {} | null => v !== undefined ? v : null;
const a7 = <T>(v: T | undefined) => v !== undefined && v !== null ? { ...v, y: 2.0 } : null;
const a8 = <T>(v: T & {}): string => match(v, (s: string) => "text", rest => "record");
const a9 = <T extends string | undefined>(v: T): {} => v ?? {};

// Too few tests
const b1 = <T>(v: T, other: Unmatched<T, undefined | null>): Unmatched<T, undefined | null> => v !== undefined ? v : other;
const b2 = <T>(v: T, other: Unmatched<T, undefined>): Unmatched<T, undefined> => v !== null ? v : other;
const b3 = <T>(v: T): Unmatched<T, undefined> => v;
const b4 = <T>(v: Unmatched<T, undefined>): Unmatched<T, null> => v;
const b5 = <T, U>(v: Unmatched<T, undefined | null>): Unmatched<U, undefined> => v;
const b6 = <T>(v: Unmatched<T, undefined | null>): Unmatched<T, string> => v;

// The type in errors
const c1 = <T>(v: T | undefined): string => v !== undefined ? v : "none";
const c2 = <T>(v: T): string => v ?? "none";
const c3 = <T>(v: T | undefined): bigint => v !== null && v !== undefined ? v.x : 0;
const c4: string[] = [1].map(v => ((<T>(v: T | undefined) => v !== undefined ? [v] : [])(v)));
