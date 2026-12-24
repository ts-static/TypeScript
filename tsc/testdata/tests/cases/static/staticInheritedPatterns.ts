// A pattern gives `undefined` or the default value for a property that is missing, also if JavaScript objects inherit one.

type Dictionary = { [key: string]: string; };

const d: Dictionary = { a: "1" };
const { constructor, a, ["toString"]: s } = d;
console.log(constructor, a, s);
const { constructor: c1, ...others } = d;
console.log(c1, others, others["toString"]);
const { valueOf: v1 = "default" } = d;
console.log(v1);

const k = (name: string): string => name;
const { [k("constructor")]: c2 = "default", [k("a")]: a2 } = d;
console.log(c2, a2);
const dictionaries: { [key: string]: Dictionary; } = { a: { b: "b" } };
const none: Dictionary = {};
const { [k("a")]: { constructor: c5 = "default" } = none, [k("b")]: { toString: s5 } = none } = dictionaries;
console.log(c5, s5);
const { [k("a")]: { toUpperCase } = "none" } = { ...d, a: "abc" };
console.log(toUpperCase());

type Optional = { name: string; toString?: () => string; in?: { constructor?: string; }; };
const r: Optional = { name: "r" };
const { toString: t1, name } = r;
console.log(t1 === undefined, name);
const { in: { constructor: c3 = "inner" } = {}, ...rest } = r;
console.log(c3, rest.name, rest.toString === undefined);

// Parameters
const parameter = ({ constructor = "default" }: { constructor?: string; }): string => constructor;
console.log(parameter({}), parameter({ constructor: "c" }));
const withDefault = ({ constructor = "default" }: { constructor?: string; } = {}): string => constructor;
console.log(withDefault(), withDefault({ constructor: "c" }));

// Within arrays, records and dictionaries
const xs: Optional[] = [r, { name: "s", toString: () => "s" }];
for (const { toString: f, name: n } of xs) console.log(f?.(), n);
const [{ toString: t2 } = r, ...[{ toString: t3 } = r]] = xs;
console.log(t2 === undefined, t3?.());
const outer: { [key: string]: Optional; } = { r };
const { r: { toString: t4 } = r, constructor: { name: n2 } = r } = outer;
console.log(t4 === undefined, n2);

// Unions
const union = (v: { kind: "a"; constructor: string; } | { kind: "b"; constructor?: string; other: string; }): string | undefined => {
    const { kind, constructor } = v;
    return constructor;
};
console.log(union({ kind: "a", constructor: "c" }), union({ kind: "b", other: "o" }));

// Patterns that can't miss a property stay as they are.
const { constructor: c4 } = { constructor: "c" };
const { other } = d;
console.log(c4, other);

// Functions in the value get the labels of the variable, too.
type Function1 = (() => string) | (() => bigint);
const functions: { toString?: () => string; valueOf: () => bigint; } = { valueOf: () => 1 };
const { toString: f1, valueOf: f2 }: { toString?: Function1; valueOf?: Function1; } = functions;
console.log(f1 === undefined, f2?.());

export {};
