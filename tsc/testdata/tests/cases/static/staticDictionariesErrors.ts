// Dictionaries and records are different types, and a known key of a dictionary is never optional
type D = { [key: string]: string };
type Known = { a: string; [key: string]: string };
type Numbers = { [key: string]: bigint };

// Known keys
type Optional = { a?: string; [key: string]: string };
type Conflict = { a: bigint; [key: string]: string };
type OptionalPart = { a?: string } & D;
type ConflictPart = { a: bigint } & D;
type With<T> = T & D;
type Filled = With<{ a?: string }>;
type FilledRight = With<{ a: string }>;
type Part<T> = { [K in keyof T]?: T[K] };
type Partly = Part<Known>;
const withD = <T>(v: T & D): T => v;
withD<{ a?: string }>({});
const withResult = <T extends { a?: bigint }>(v: T): { v: T & D }[] => [];
withResult<{ a: bigint }>({ a: 1 });

// A dictionary doesn't convert to a record, unless it certainly has all of its properties
const h = (d: D): { a?: string } => d;
const j = (v: Known): { a: string; b?: string } => v;
const missing = (d: D): { a: string } => d;
const missingKnown = (d: D): Known => d;
const deep = (v: { d: D }[]): { d: { a?: string } }[] => v;
const parameter = (f: (r: { a: string }) => string): (d: D) => string => f;
const generic = <T extends Numbers>(v: T): { a?: bigint } => v;
const wrongEntry = (v: { a: string; b: bigint }): Known => v;

// A pattern can't convert the value of a known key yet, if it also reads the value in another way
type One = { a: 1; [key: string]: double };
const twice = (v: One, k: string): double | undefined => {
    const { a, [k]: x } = v;
    return x;
};
type Inner = { a: { constructor?: string; x: bigint }; [key: string]: { constructor?: string } };
const readInner = (v: Inner, k: string): string | undefined => {
    const { [k]: { constructor } = {} } = v;
    return constructor;
};
// The type of the key decides whether the value is converted.
const genericKey = <K extends string>(v: One, k: K): One[K] => {
    const { [k]: x } = v;
    return x;
};
const genericBoth = <T extends One, K extends keyof T>(v: T, k: K): T[K] => {
    const { [k]: x } = v;
    return x;
};

// Later parts of a literal can replace a property
const k1 = (k: string): bigint => ({ a: 1, [k]: "x" }).a;
const k2 = (k: "a" | "b"): bigint => ({ a: 1, [k]: "x" }).a;
const k3 = <K extends string>(k: K): { a: bigint } => ({ a: 1, [k]: "x" });
const k4 = (k: string): bigint => ({ ab: 1, [`a${k}` as const]: "x" }).ab;
const s1 = (d: D): { a: bigint } => ({ a: 1, ...d });
const s2 = (d: { b: string } | D): { a: bigint } => ({ a: 1, ...d });

// The entries of an earlier part are still there
const e1 = (d: D): { a: bigint; b?: bigint } => ({ ...d, a: 1 });
const e2 = (d: D, o: { a?: bigint }): bigint | undefined => ({ ...d, ...o }).a;
const e3 = (k: string): { b: bigint; a?: bigint } => ({ [k]: "x", ...{ b: 1 } });
const e4 = (d: D, k: string): string | undefined => ({ ...d, a: 1 })[k];

// A record doesn't satisfy a constraint that is or contains a dictionary
const same = <T extends Json>(v: T): T => v;
same<{ a: string }>({ a: "s" });
const inner = <T extends { d: D }>(v: T): T => v;
inner<{ d: { a: string } }>({ d: { a: "s" } });
inner<{ d: Known }>({ d: { a: "s" } }).d.a;
const pass = <U extends { a: string }>(u: U) => same(u);
pass<{ a: string; f: () => string }>({ a: "s", f: () => "f" });

// A method can't get the label that it would need
const key = (k: string): string => k;
const method = { m(): bigint { return 1; }, [key("a")]: (): string => "s" };
export {};
