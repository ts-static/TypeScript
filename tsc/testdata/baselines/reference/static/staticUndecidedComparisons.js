//// [tests/cases/static/staticUndecidedComparisons.ts] ////

//// [staticUndecidedComparisons.ts]
// Types that contain ever larger versions of themselves. Where the compiler can't find out whether one converts to another, it
// must not take this for "no": a value would become a later member of a union, although an earlier one takes it.

type Nested<T> = { v: T; n?: Nested<T[]> };
type Named<S> = { v: S; w: string; n?: Named<S> };
type Plain<S> = { v: S; n?: Plain<S> };

// "Yes": the source stays the same on each level
export type Union1 = Nested<string[]> | Named<[]>;
type Loop = Loop[];
type Union2 = Nested<Loop> | Named<Loop>;
const f1 = <T extends Nested<string[]>>(t: T): string[] => t.v;
f1<Plain<[]>>({ v: [] });
// The target stays the same
type Texts1 = string | Texts1[];
type Wide = { v: Texts1; n?: Wide };
type Union3 = Wide | { v: string; w: string; n?: Nested<string[]> };

// "No": there is a difference near the top, next to a part that grows
type Nested2<T> = { n?: Nested2<T[]>; v: T; w: bigint };
type Named2<S> = { n?: Named2<S>; v: S; w: string };
export type Union4 = Nested2<string[]> | Named2<[]>;
const no1 = (x: Named2<[]>): Nested2<string[]> => x;
const f2 = <T extends Nested2<string[]>>(t: T): string[] => t.v;
f2<Named2<[]>>({ v: [], w: "w" });
// On a level below
type Deep<T> = { v: T extends string[][][][][] ? bigint : T; n?: Deep<T[]> };
export type Union5 = Deep<string> | Nested<string>;
const no2 = (x: Nested<string>): Deep<string> => x;

// Undecided: the condition is false on all levels, but the declarations don't show it
type Never<T> = { v: T extends { never: "ever" } ? bigint : string; n?: Never<T[]> };
type Texts<T> = { v: string; n?: Texts<T[]> };
type Union6 = Texts<string> | Never<string>;
const never1: Never<string> = { v: "a" };
const undecided1: Texts<string> = never1;
f3<Never<string>>(never1);
function f3<T extends Texts<string>>(t: T): string { return t.v; }
// The first member. The order is only checked where a union is written.
type Or<A, B> = A | B;
type More<T> = { v: T extends { never: "ever" } ? bigint : string; w: string; n?: More<T[]> };
const more1: More<string> = { v: "a", w: "w" };
const undecided2: Or<Texts<string>, Never<string>> = more1;
const undecided3: Or<Never<string>, Texts<string>> = more1;
const undecided4 = <T>(t: T): T | Texts<string> | Never<string> => more1;
// Its own type takes the value, whatever stands before it
const member: Or<Texts<string>, Never<string>> = never1;
const memberOfGeneric = <T>(t: T): T | Texts<string> | Never<string> => never1;
// A part of a record, where the literal decides
type Tagged = Or<{ kind: "a"; x: Texts<string> }, { kind: "b"; x: Never<string> }>;
const undecided5 = (kind: "a" | "b"): Tagged => ({ kind, x: never1 });
const decided1: Tagged = { kind: "b", x: never1 };
const undecided6: Or<{ x: Texts<string>; y: string }, { x: bigint | Never<string>; y: string }> = { x: never1, y: "" };
// Handlers
const undecided7 = (x: Never<string> | string) => match(x, (t: Texts<string>) => "texts", rest => "rest");
// Functions
const undecided8: Or<() => Texts<string>, () => Never<string>> = () => more1;
const undecided9 = (x: (() => Never<string>) | string) => match(x, (f: () => Texts<string>) => "texts", rest => "rest");
// Generic code, where the types decide before the type arguments are filled in
const undecided10 = <T extends Never<string>>(x: T): Or<Texts<string>, Never<string>> => x;
undecided10(never1);
const decided2 = <T, U>(x: () => T): Or<U, () => T> => x;
decided2<Never<string>, () => Texts<string>>(() => never1);
const undecided11 = <T, U>(x: { t: T } | string) => match(x, (u: { t: U }) => "u", rest => "rest");
undecided11<Never<string>, Texts<string>>("");
// A generic function as a value takes its type arguments from the first function type
const generic = <T>(x: T): Never<string> => never1;
const undecided12: Or<(x: string) => Texts<string>, (x: string) => Never<string>> = generic;


//// [staticUndecidedComparisons.js]
// Types that contain ever larger versions of themselves. Where the compiler can't find out whether one converts to another, it
// must not take this for "no": a value would become a later member of a union, although an earlier one takes it.
const f1 = (t) => t.v;
f1({ v: [] });
const no1 = (x) => x;
const f2 = (t) => t.v;
f2({ v: [], w: "w" });
const no2 = (x) => x;
const never1 = { v: "a" };
const undecided1 = never1;
f3(never1);
function f3(t) { return t.v; }
const more1 = { v: "a", w: "w" };
const undecided2 = more1;
const undecided3 = more1;
const undecided4 = (t) => more1;
// Its own type takes the value, whatever stands before it
const member = never1;
const memberOfGeneric = (t) => never1;
const undecided5 = (kind) => ({ kind, x: never1 });
const decided1 = { kind: "b", x: never1 };
const undecided6 = { x: never1, y: "" };
// Handlers
const undecided7 = (x) => match(x, (t) => "texts", rest => "rest");
// Functions
const undecided8 = () => more1;
const undecided9 = (x) => match(x, (f) => "texts", rest => "rest");
// Generic code, where the types decide before the type arguments are filled in
const undecided10 = (x) => x;
undecided10(never1);
const decided2 = (x) => x;
const decided2_1 = (x) => __label_1(x, 1);
decided2_1(() => never1);
const undecided11 = (x) => match(x, (u) => "u", rest => "rest");
undecided11("");
// A generic function as a value takes its type arguments from the first function type
const generic = (x) => never1;
const undecided12 = generic;
function __label_1(f, label) {
    const original = f.original ?? f;
    return Object.defineProperties((...a) => original(...a), { label: { value: label }, original: { value: original } });
}
export {};
