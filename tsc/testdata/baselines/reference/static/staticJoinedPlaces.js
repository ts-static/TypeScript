//// [tests/cases/static/staticJoinedPlaces.ts] ////

//// [staticJoinedPlaces.ts]
// The type of a joined value and the emitted code agree about its member, wherever the value is read or stored afterwards.


export {};

const kindOf = (v: bigint | double | decimal | string): string => match(v, (_: bigint) => "bigint", (_: double) => "double", (_: decimal) => "decimal", _ => "string");

// A record under a computed key, next to a `{}` that was written as a value (ticket 177)
type Note = { text: string };
const key = (name: string): string => name;
const note: Note = { text: "call back" };
const start = { first: {} };
const notes = { ...start, [key("first")]: note };
const text = match(notes.first, ({ text }: Note) => text, _ => "empty");
console.log("computed:", notes, text);
const inside = { list: { ...start, [key("first")]: note }, get: () => ({ first: {}, [key("first")]: note }) };
console.log("inside:", match(inside.list.first, ({ text }: Note) => text, _ => "empty"), match(inside.get().first, ({ text }: Note) => text, _ => "empty"));

// A type argument can be `undefined`, and a joined type mentions it several times. The property has to stay.
const known = <T>(v: T) => ({ [key("x")]: 1, y: v ?? v });
const several = <T, U>(v: T | U) => ({ [key("x")]: 1, y: v });
const entry = <T, U>(v: { y: T | U }): { [key: string]: U | bigint | T } => v;
const optional = <T, U>(v: { y: T | U }): { y?: T | U } => v;
console.log("undefined:", known(undefined), several<undefined, 1>(undefined), entry<undefined, 1>({ y: undefined }), optional<undefined, 1>({ y: undefined }));

// The value under a computed key keeps its type, so the type of a known key is right (ticket 185)
type Point = { x: double; y: double };
const move = <T extends Point>(point: T, key: string) => {
    const { x, ...rest } = point;
    return { rest, point, [key]: point };
};
const moved = move<Point>({ x: 1.5, y: 2.5 }, "point");
console.log("known:", moved.point.x * 2.0, moved);
const point: Point = { x: 1.5, y: 2.5 };
const place = { rest: { y: 1.5 }, point, [key("point")]: point };
console.log("known:", place.point.x * 2.0);
const two: 2 = 2;
const sizes = { half: 0.5, two, [key("two")]: two };
console.log("known:", kindOf(sizes.two), kindOf(sizes.half));
const lists = { small: [{ y: 1.5 }], large: [point], [key("large")]: [point] };
console.log("known:", (lists.large[0]?.x ?? 0.0) * 2.0);
const short = () => "short";
const long = (name: string) => `long ${name}`;
const functions = { long, short, [key("short")]: short };
console.log("known:", functions.short(), match(functions.long, (f: () => string) => f(), f => f("x")));
const dictionary: { [key: string]: Point } = { point };
const spread = { rest: { y: 1.5 }, ...dictionary };
console.log("known:", match(spread["point"], ({ x }: Point) => x * 2.0, _ => 0.0));

// A property of a `T` whose members convert to each other (ticket 192)
type Post = { kind: "image"; info: { width?: double } } | { kind: "text"; info: {} };
type Draft = { kind: "text"; info: { width: string } };
const infoOf = <T extends Post>(post: T) => post.info;
const infoOfText = <T extends Post>(post: T) => post["info"];
const infoOfPattern = <T extends Post>({ info }: T) => info;
const infoOfKey = <T extends Post, K extends "info">(post: T, key: K) => post[key];
const draft: Draft = { kind: "text", info: { width: "wide" } };
const info: { width?: double } = infoOf<Draft>(draft);
console.log("reads:", info, infoOf<Draft>(draft), infoOfText<Draft>(draft), infoOfPattern<Draft>(draft), infoOfKey<Draft, "info">(draft, "info"));
class Tag { readonly name: string; constructor(name: string) { this.name = name; } }
type Marked = { v: { tag?: Tag; get?: () => double } } | { v: { note?: string } };
const markOf = <T extends Marked>(v: T) => v.v;
const nameOf = (v: { tag?: Tag; get?: () => double } | { note?: string }) => match(v, ({ tag }: { tag: Tag }) => tag.name, ({ note }: { note: string }) => note, _ => "nothing");
console.log("reads:", nameOf(markOf<{ v: { tag: string; note: string } }>({ v: { tag: "t", note: "n" } })), nameOf(markOf<{ v: { tag: Tag } }>({ v: { tag: new Tag("t") } })));

// The labels of functions don't convert the other values (ticket 195)
const texts: (string | double)[] = ["auto"];
const withLast = (last: 2 | "none" | (() => string)) => [...texts, last] as const;
const last = withLast(2);
console.log("labels:", last.length, match(last[1], (n: bigint) => "bigint", _ => "other"));
type Text = (name: string) => string;
const add = (v: { a: double; b: Text } | { y: 1 | 2 | (() => bigint); x: () => bigint }) => ({ [key("a")]: 1, ...v });
console.log("labels:", match(add({ x: () => 1, y: 2 }), ({ y }: { y: bigint | (() => bigint) }) => match(y, (n: bigint) => `bigint ${n}`, _ => "function"), _ => "no y"));
const amounts: (decimal | double)[] = [0.5];
const withAmount = (last: 2 | { width: double; note: string } | (() => string)) => [...amounts, last, last] as const;
console.log("labels:", withAmount(2).length, withAmount({ width: 1.5, note: "n" }).map(v => match(v, ({ note }: { note: string }) => note, _ => "other")));
const before = (first: 1 | (() => string), rest: (double | (() => string))[]) => [first, ...rest] as const;
console.log("labels:", match(before(1, [1.5])[0], (n: bigint) => "bigint", _ => "other"));
const withOptional = (tail: [2?], last: 3 | (() => string)) => [...texts, ...tail, last] as const;
console.log("labels:", withOptional([2], 3).map(v => match(v, (n: bigint) => `bigint ${n}`, (n: double) => "double", (t: string) => "text", _ => "function")), withOptional([], () => "f").map(v => match(v, (f: () => string) => f(), _ => "value")));

// Recursive types, dictionaries, tuples and template strings
type Tree = { name: string; children: Tree[] };
type Labelled = { name: string; label: string; children: Labelled[] };
const tree: Tree = { name: "a", children: [] };
const labelled: Labelled = { name: "b", label: "l", children: [{ name: "c", label: "m", children: [] }] };
const either = (b: boolean) => b ? tree : labelled;
console.log("recursive:", either(true), either(false).children);
const entries = (b: boolean, one: { [key: string]: Note }, other: { [key: string]: { text: string; at: double } }) => b ? one : other;
console.log("dictionaries:", entries(false, {}, { a: { text: "x", at: 1.5 } }));
const pair = (b: boolean, one: [Note, 1], other: [{ text: string; at: double }, bigint]) => b ? one : other;
console.log("tuples:", pair(false, [note, 1], [{ text: "x", at: 1.5 }, 2]));
const id = (b: boolean, one: `n${bigint}`, other: string) => b ? one : other;
console.log("templates:", id(true, "n1", "x"), match(id(false, "n1", "n2"), (_: `n${bigint}`) => "number", _ => "text"));

// Types that grow
type Nested<T> = { v: T; n?: Nested<T[]> };
type More<T> = { v: T; w: string; n?: More<T[]> };
const nested = (b: boolean, one: Nested<string>, other: More<string>) => b ? one : other;
console.log("growing:", nested(false, { v: "a" }, { v: "a", w: "b", n: { v: ["c"], w: "d" } }));

// Narrowing by an assignment and by a comparison agrees with the member that the value has
type Animal = { name: string };
type Dog = { name: string; breed: string };
type OrDog<T> = T | Dog;
const rex: Dog = { name: "Rex", breed: "Collie" };
const pet: OrDog<Animal> = rex;
console.log("narrowing:", pet, match(pet, ({ breed }: Dog) => breed, _ => "no breed"));
const oneOrCount = (b: boolean, count: bigint) => b ? 1 : count;
console.log("literals:", oneOrCount(true, 2) === 1, oneOrCount(false, 2) === 1, match(oneOrCount(false, 2), (_: 1) => "one", _ => "more"));

// A literal next to its base type doesn't change how `===` compares numbers of different types.
type Amount = 2 | "a" | double;
const double2: double = 2.0;
const isSame = (v: Amount, w: Amount) => v === w;
const isSameNext = (v: 1.0 | Amount, w: Amount) => v === w;
const isSameGeneric = <T extends Data>(v: 1.0 | T, w: T) => v === w;
const isSameJoined = (b: boolean, one: 1.0, v: Amount, w: Amount) => (b ? one : v) === w;
const isSameCount = (b: boolean, one: 1, v: bigint | double, w: bigint | double) => (b ? one : v) === w;
console.log("equality:", isSame(two, double2), isSameNext(two, double2), isSameGeneric<Amount>(two, double2), isSameJoined(false, 1.0, two, double2), isSameCount(false, 1, 1.0, 1), isSameCount(true, 1, 2.5, 1));

// In a method of a class, and in a generic function whose type argument has functions
class Shelf {
    readonly items: Animal[];
    constructor(items: Animal[]) { this.items = items; }
    first<U>(other: U) { return this.items[0] ?? other; }
}
console.log("classes:", new Shelf([]).first(rex), new Shelf([{ name: "Tom" }]).first(rex));
const choose = <S, T>(b: boolean, s: S, t: T) => { const all = [s, t]; return b ? all[0] : t; };
console.log("versions:", match(choose(true, long, short), (f: () => string) => f(), f => f?.("y")), match(choose(false, long, short), (f: () => string) => f(), f => f?.("y")));


//// [staticJoinedPlaces.js]
// The type of a joined value and the emitted code agree about its member, wherever the value is read or stored afterwards.
import { Class as __Class, decimal as __decimal, equal as __equal, toDecimal as __toDecimal } from "./ts-static-runtime.mjs";
import { Tag as __Tag, Shelf as __Shelf } from "./staticJoinedPlaces.classes.mjs";
const kindOf = (v) => typeof v === "bigint" ? ((_) => "bigint")(v) : typeof v === "number" ? ((_) => "double")(v) : v instanceof __decimal ? ((_) => "decimal")(v) : (_ => "string")(v);
const key = (name) => name;
const note = { text: "call back" };
const start = { first: {} };
const notes = { ...start, [key("first")]: note };
const text = (v_1 => Object.hasOwn(v_1, "text") ? (({ text }) => text)(v_1) : (_ => "empty")(v_1))(notes.first);
console.log("computed:", notes, text);
const inside = { list: { ...start, [key("first")]: note }, get: () => ({ first: {}, [key("first")]: note }) };
console.log("inside:", (v_2 => Object.hasOwn(v_2, "text") ? (({ text }) => text)(v_2) : (_ => "empty")(v_2))(inside.list.first), (v_3 => Object.hasOwn(v_3, "text") ? (({ text }) => text)(v_3) : (_ => "empty")(v_3))(inside.get().first));
// A type argument can be `undefined`, and a joined type mentions it several times. The property has to stay.
const known = (v) => ({ [key("x")]: 1n, y: v ?? v });
const several = (v) => ({ [key("x")]: 1n, y: v });
const entry = (v) => v;
const optional = (v) => __convert_1(v);
console.log("undefined:", known(undefined), several(undefined), entry({ y: undefined }), optional({ y: undefined }));
const move = (point, key) => {
    const { x, ...rest } = point;
    return { rest, point, [key]: point };
};
const moved = move({ x: 1.5, y: 2.5 }, "point");
console.log("known:", moved.point.x * 2.0, moved);
const point = { x: 1.5, y: 2.5 };
const place = { rest: { y: 1.5 }, point, [key("point")]: point };
console.log("known:", place.point.x * 2.0);
const two = 2n;
const sizes = { half: 0.5, two, [key("two")]: two };
console.log("known:", kindOf(sizes.two), kindOf(sizes.half));
const lists = { small: [{ y: 1.5 }], large: [point], [key("large")]: [point] };
console.log("known:", (lists.large[0]?.x ?? 0.0) * 2.0);
const short = () => "short";
const long = (name) => `long ${name}`;
const functions = { long: __label_1(long, 0), short, [key("short")]: __label_1(short, 1) };
console.log("known:", functions.short(), (v_4 => v_4.label === 1 ? ((f) => f())(v_4) : (f => f("x"))(v_4))(functions.long));
const dictionary = { point };
const spread = { rest: { y: 1.5 }, ...dictionary };
console.log("known:", (v_5 => typeof v_5 === "object" && Object.hasOwn(v_5, "x") ? (({ x }) => x * 2.0)(v_5) : (_ => 0.0)(v_5))(spread["point"]));
const infoOf = (post) => __convert_2(post.info);
const infoOfText = (post) => __convert_2(post["info"]);
const infoOfPattern = ({ info }) => __convert_2(info);
const infoOfKey = (post, key) => post[key];
const draft = { kind: "text", info: { width: "wide" } };
const info = infoOf(draft);
console.log("reads:", info, infoOf(draft), infoOfText(draft), infoOfPattern(draft), infoOfKey(draft, "info"));
class Tag extends __Tag {
    name;
    constructor(name) { super(); this.name = name; }
}
const markOf = (v) => __convert_3(v.v);
const markOf_1 = (v) => v.v;
const nameOf = (v) => v.tag instanceof __Tag ? (({ tag }) => tag.name)(__convert_4(v)) : typeof v.note === "string" ? (({ note }) => note)(v) : (_ => "nothing")(v);
console.log("reads:", nameOf(markOf({ v: { tag: "t", note: "n" } })), nameOf(markOf_1({ v: { tag: new Tag("t") } })));
// The labels of functions don't convert the other values (ticket 195)
const texts = ["auto"];
const withLast = (last) => [...texts, last];
const last = withLast(2n);
console.log("labels:", BigInt(last.length), (v_6 => typeof v_6 === "bigint" ? ((n) => "bigint")(v_6) : (_ => "other")(v_6))(last[1]));
const add = (v) => ({ [key("a")]: 1n, ...__convert_5(v) });
console.log("labels:", (v_7 => typeof v_7.y === "bigint" || (typeof v_7.y === "function" && v_7.y.label === 1) ? (({ y }) => typeof y === "bigint" ? ((n) => `bigint ${n}`)(y) : (_ => "function")(y))(__convert_9(v_7)) : (_ => "no y")(v_7))(add({ x: () => 1n, y: 2n })));
const amounts = [__toDecimal(0.5)];
const withAmount = (last) => [...amounts, last, last];
console.log("labels:", BigInt(withAmount(2n).length), withAmount({ width: 1.5, note: "n" }).map(v => !(v instanceof __Class) && typeof v === "object" ? (({ note }) => note)(__convert_10(v)) : (_ => "other")(v)));
const before = (first, rest) => [first, ...rest];
console.log("labels:", (v_8 => typeof v_8 === "bigint" ? ((n) => "bigint")(v_8) : (_ => "other")(v_8))(before(1n, [1.5])[0]));
const withOptional = (tail, last) => [...texts, ...tail, last];
console.log("labels:", withOptional([2n], 3n).map(v => typeof v === "bigint" ? ((n) => `bigint ${n}`)(v) : typeof v === "number" ? ((n) => "double")(v) : typeof v === "string" ? ((t) => "text")(v) : (_ => "function")(v)), withOptional([], () => "f").map(v => typeof v === "function" ? ((f) => f())(v) : (_ => "value")(v)));
const tree = { name: "a", children: [] };
const labelled = { name: "b", label: "l", children: [{ name: "c", label: "m", children: [] }] };
const either = (b) => b ? tree : labelled;
console.log("recursive:", either(true), either(false).children);
const entries = (b, one, other) => b ? one : other;
console.log("dictionaries:", entries(false, {}, { a: { text: "x", at: 1.5 } }));
const pair = (b, one, other) => b ? one : other;
console.log("tuples:", pair(false, [note, 1n], [{ text: "x", at: 1.5 }, 2n]));
const id = (b, one, other) => b ? one : other;
console.log("templates:", id(true, "n1", "x"), (v_9 => /^n(?:[+-]?\d+)$/.test(v_9) ? ((_) => "number")(v_9) : (_ => "text")(v_9))(id(false, "n1", "n2")));
const nested = (b, one, other) => b ? one : other;
console.log("growing:", nested(false, { v: "a" }, { v: "a", w: "b", n: { v: ["c"], w: "d" } }));
const rex = { name: "Rex", breed: "Collie" };
const pet = rex;
console.log("narrowing:", pet, Object.hasOwn(pet, "breed") ? (({ breed }) => breed)(pet) : (_ => "no breed")(pet));
const oneOrCount = (b, count) => b ? 1n : count;
console.log("literals:", oneOrCount(true, 2n) === 1n, oneOrCount(false, 2n) === 1n, (v_10 => v_10 === 1n ? ((_) => "one")(v_10) : (_ => "more")(v_10))(oneOrCount(false, 2n)));
const double2 = 2.0;
const isSame = (v, w) => __equal(v, w);
const isSameNext = (v, w) => __equal(v, w);
const isSameGeneric = (v, w) => __equal(v, w);
const isSameJoined = (b, one, v, w) => __equal((b ? one : v), w);
const isSameCount = (b, one, v, w) => __equal((b ? one : v), w);
console.log("equality:", isSame(two, double2), isSameNext(two, double2), isSameGeneric(two, double2), isSameJoined(false, 1.0, two, double2), isSameCount(false, 1n, 1.0, 1n), isSameCount(true, 1n, 2.5, 1n));
// In a method of a class, and in a generic function whose type argument has functions
class Shelf extends __Shelf {
    items;
    constructor(items) { super(); this.items = items; }
    first(other) { return this.items[0] ?? other; }
}
console.log("classes:", new Shelf([]).first(rex), new Shelf([{ name: "Tom" }]).first(rex));
const choose = (b, s, t) => { const all = [s, t]; return b ? all[0] : t; };
const choose_1 = (b, s, t) => { const all = [__label_1(s, 0), __label_1(t, 1)]; return b ? all[0] : __label_1(t, 1); };
console.log("versions:", (v_11 => typeof v_11 === "function" && v_11.label === 1 ? ((f) => f())(v_11) : (f => f?.("y"))(v_11))(choose_1(true, long, short)), (v_12 => typeof v_12 === "function" && v_12.label === 1 ? ((f) => f())(v_12) : (f => f?.("y"))(v_12))(choose_1(false, long, short)));
function __convert_1(v) {
    return { ...(v.y !== void 0 && { y: v.y }) };
}
function __label_1(f, label) {
    const original = f.original ?? f;
    return Object.defineProperties((...a) => original(...a), { label: { value: label }, original: { value: original } });
}
function __convert_2(v) {
    return {};
}
function __convert_3(v) {
    return { note: v.note };
}
function __convert_4(v) {
    return { tag: v.tag };
}
function __convert_5(v) {
    return Object.hasOwn(v, "a") ? __convert_8(v) : __convert_6(v);
}
function __convert_6(v) {
    return { y: __convert_7(v.y), x: __label_1(v.x, 1) };
}
function __convert_7(v) {
    return typeof v === "function" ? __label_1(v, 1) : v;
}
function __convert_8(v) {
    return { a: v.a, b: __label_1(v.b, 0) };
}
function __convert_9(v) {
    return { y: v.y };
}
function __convert_10(v) {
    return { note: v.note };
}
//// [staticJoinedPlaces.classes.mjs]
import { Class as __Class } from "./ts-static-runtime.mjs";
export class Tag extends __Class {}
export class Shelf extends __Class {}
//// [ts-static-runtime.mjs]
// The runtime of ts-static. All files of a program share it, so that they recognise each other's values.

// All classes extend this one, also those of the program. So `v instanceof Class` tells their values apart from records.
export class Class {}

// An expected failure. Unlike an error of JavaScript, it has no stack trace.
export class Error extends Class {
    constructor(message) {
        super();
        this.message = message;
    }
}

// An exact number: `digits` times ten to the power of `exponent`. The digits are a whole number that doesn't end in a zero,
// so equal numbers have equal fields.
export class decimal extends Class {
    constructor(digits, exponent) {
        super();
        this.digits = digits;
        this.exponent = exponent;
    }
    // Writes the number as JavaScript does, but with every digit.
    toString() {
        const sign = this.digits.startsWith("-") ? "-" : "";
        const digits = this.digits.slice(sign.length);
        const point = BigInt(digits.length) + this.exponent;
        if (point <= -6n || point > 21n) {
            const fraction = digits.length > 1 ? "." + digits.slice(1) : "";
            return `${sign}${digits[0]}${fraction}e${point > 0n ? "+" : ""}${point - 1n}`;
        }
        const length = Number(point);
        if (length <= 0) return `${sign}0.${"0".repeat(-length)}${digits}`;
        return sign + (length < digits.length ? `${digits.slice(0, length)}.${digits.slice(length)}` : digits.padEnd(length, "0"));
    }
    [Symbol.for("nodejs.util.inspect.custom")](depth, options) {
        return options.stylize(this.toString(), "number");
    }
}

// Compares the contents of two values. A missing property equals `undefined`, and `NaN` equals itself. `parts` has functions that
// compare certain properties or elements, and `rest` compares all others. They don't apply to classes.
export function equal(a, b, parts = {}, rest = (a, b) => equal(a, b)) {
    if (a === b || a !== a && b !== b) return true;
    if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false;
    const equalPart = (key, x, y) => (Object.hasOwn(parts, key) ? parts[key] : rest)(x, y);
    if (Array.isArray(a) || Array.isArray(b)) {
        return Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((x, i) => equalPart(i, x, b[i]));
    }
    // Some records have no prototype, so it only matters for classes.
    if (a instanceof Class || b instanceof Class) {
        return Object.getPrototypeOf(a) === Object.getPrototypeOf(b) && Object.keys(a).every(key => equal(a[key], b[key]));
    }
    return Object.keys(a).every(key => equalPart(key, a[key], Object.hasOwn(b, key) ? b[key] : undefined)) &&
        Object.keys(b).every(key => b[key] === undefined || Object.hasOwn(a, key));
}

// Compares a value with one whose number was written as a literal, which is compared as a number of the value's type. `exact` is
// the `decimal` if the literal is rounded. If `type` is given, only numbers of this JavaScript type come from literals.
export function equalLiteral(value, literal, exact, type = typeof literal) {
    const isBigInt = typeof literal === "bigint";
    if (typeof literal !== type || !isBigInt && !Number.isFinite(literal)) return equal(value, literal);
    if (value instanceof decimal) return equal(value, exact ?? toDecimal(literal));
    return isBigInt && typeof value === "number" ? value == literal : value === literal;
}

// Converts a `bigint`, a finite number or the text of a number, which can also be written as `+1`, `1.` or `.5`.
export function toDecimal(value) {
    const [, sign, whole, fraction = "", exponent = "0"] = /^\+?(-?)(\d*)(?:\.(\d*))?(?:[eE]([-+]?\d+))?$/.exec(String(value));
    const digits = whole + fraction;
    let start = 0, end = digits.length;
    while (start < end && digits[start] === "0") start++;
    while (end > start && digits[end - 1] === "0") end--;
    if (start === end) return new decimal("0", 0n);
    return new decimal(sign + digits.slice(start, end), BigInt(exponent) + BigInt(whole.length - end));
}

// Returns a number that is less than, equal to or greater than 0, like the order of two `decimal` values. It never writes out the
// digits that an exponent stands for.
export function compare(a, b) {
    const sign = value => value.digits === "0" ? 0 : value.digits.startsWith("-") ? -1 : 1;
    const signOfA = sign(a);
    if (signOfA !== sign(b)) return signOfA - sign(b);
    if (signOfA === 0) return 0;
    const start = signOfA < 0 ? 1 : 0;
    const digitsOfA = a.digits.slice(start), digitsOfB = b.digits.slice(start);
    // The places of the first digits decide, and after that the digits themselves, which are compared from the left as texts.
    const pointOfA = BigInt(digitsOfA.length) + a.exponent, pointOfB = BigInt(digitsOfB.length) + b.exponent;
    if (pointOfA !== pointOfB) return pointOfA < pointOfB ? -signOfA : signOfA;
    return digitsOfA === digitsOfB ? 0 : digitsOfA < digitsOfB ? -signOfA : signOfA;
}

// Splits a text for an array pattern. `parts` has the index of a part for each group of the regular expression, and a function
// that reads the part from its text.
export function splitText(text, pattern, length, parts) {
    const result = new Array(length).fill(undefined);
    const groups = pattern.exec(text);
    parts.forEach(([index, read], i) => {
        const group = groups[i + 1];
        if (group !== undefined) result[index] = read === undefined ? group : read(group);
    });
    return result;
}

// Used if the first of several values can be a text with a `%`, which JavaScript would take as a format.
export const console = {
    log(...values) {
        if (typeof values[0] === "string") values.unshift("%s");
        globalThis.console.log(...values);
    },
};

export const JSON = {
    parse(text) {
        try {
            return globalThis.JSON.parse(text, (key, value, context) => typeof value === "number" ? toDecimal(context.source) : value);
        }
        catch (error) {
            // Everything else is a panic, such as valid JSON that is nested too deeply.
            if (error instanceof SyntaxError) return new Error(error.message);
            throw error;
        }
    },
};

export function toDouble(value) {
    return Number(`${value.digits}e${value.exponent}`);
}

const maximumDigits = 1_000_000n;

// The exponent can be so large that the result wouldn't fit into memory, so its size is checked first.
export function toBigint(value) {
    const sign = value.digits.startsWith("-") ? "-" : "";
    const digits = value.digits.slice(sign.length);
    const length = BigInt(digits.length) + value.exponent;
    if (length > maximumDigits) return new Error(`A bigint can't be made from a number with more than ${maximumDigits} digits`);
    if (length < 0n) return 0n;
    const whole = digits.slice(0, Number(length)).padEnd(Number(length), "0");
    const rounded = BigInt(whole) + (digits[Number(length)] >= "5" ? 1n : 0n);
    return sign ? -rounded : rounded;
}

// Only Node.js has files and arguments. The rest of the runtime also works elsewhere.
export const commandLineArguments = globalThis.process?.argv.slice(2) ?? [];

export function readTextFile(path) {
    let bytes;
    try {
        bytes = process.getBuiltinModule("node:fs").readFileSync(path);
    }
    catch (error) {
        return new Error(error.message);
    }
    try {
        return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    }
    catch {
        return new Error(`'${path}' is not a UTF-8 text file, or it is too large`);
    }
}
