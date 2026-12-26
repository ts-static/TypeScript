// The type of a joined value and the emitted code agree about its member, wherever the value is read or stored afterwards.

// @module: esnext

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
