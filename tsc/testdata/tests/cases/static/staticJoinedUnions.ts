// An inferred union drops nothing: `?:`, `??`, lists, several `return`s, `match` and spreads only join values, and only identical
// types are merged. See "Which member takes a value" in docs/ts-static/type-theory.md.

// @module: esnext

export {};

type User = { name: string; email: string } | { name: string };
const ann: User = { name: "Ann", email: "ann@example.org" };
const bob: User = { name: "Bob" };

const pick = (b: boolean, u: User, v: User): User => b ? u : v;
const orElse = (u: User | undefined, v: User): User => u ?? v;
const known = (u: User | null, v: User): User => match(u, (n: null) => v, rest => rest);
const same = (b: boolean, u: User, v: User): User => { if (b) return u; return v; };
console.log(pick(true, ann, bob), orElse(ann, bob), known(ann, bob), same(true, ann, bob));

type Admin = { name: string; rights: string[] };
type Guest = { name: string };
const admin: Admin = { name: "Eve", rights: ["edit"] };
const guest: Guest = { name: "Joe" };
const orNull = (b: boolean, u: Admin | Guest) => b ? u : null;
const both = (u: Admin | Guest, v: Admin | Guest) => [u, v];
const one = (u: Admin | Guest) => [u];
console.log(orNull(true, admin), both(guest, admin), one(admin));

// In either order, and the same as in a generic function.
const either = <S, T>(b: boolean, left: S, right: T): S | T => b ? left : right;
export const branch = (b: boolean) => b ? guest : admin;
export const swapped = (b: boolean) => b ? admin : guest;
export const fallback = (u: Guest | undefined) => u ?? admin;
export const returned = (n: bigint) => {
    if (n === 1) return guest;
    if (n === 2) return admin;
    return null;
};
export const matched = (v: bigint | string) => match(v, (n: bigint) => guest, text => admin);
export const rest = (v: Admin | string) => match(v, (text: string) => guest, rest => rest);
export const list = [guest, admin, guest];
export const spreadList = [...[guest], ...[admin]];
console.log(branch(false), swapped(true), fallback(undefined), returned(2), matched("x"), rest(admin), list, spreadList, either(false, guest, admin));

// Members that convert to each other.
type Width = { x: bigint; y?: string };
type Height = { x: bigint; z?: string };
const width: Width = { x: 1, y: "y" };
const height: Height = { x: 2, z: "z" };
export const size = (b: boolean) => b ? width : height;
console.log(size(true), size(false), [width, height]);

// A property that a later spread can leave out.
const change: { user?: Guest } = {};
export const spread = { ...{ user: admin }, ...change };
export const writtenFirst = { user: admin, ...change };
console.log(spread, writtenFirst);

// A type that isn't a record, next to one that it would be a subtype of.
export const orEmpty = (v: string | undefined) => v ?? {};
export const textOrEmpty = (b: boolean) => b ? "x" : {};
export const listWithEmpty = ["x", {}];
const none: { v?: {} } = {};
export const spreadWithEmpty = { v: "x", ...none };
const empty = <T extends string>(v: T, b: boolean) => b ? v : {};
export const arrayOrEmpty = (b: boolean) => b ? [1] : {};
export const functionOrEmpty = (b: boolean) => b ? () => "f" : {};
export const arrayOrOptional = (b: boolean, size: { size?: double }) => b ? [1] : size;
console.log(orEmpty("a"), orEmpty(undefined), textOrEmpty(true), textOrEmpty(false), listWithEmpty, spreadWithEmpty, empty("t", true), empty("t", false));
console.log(arrayOrEmpty(true), arrayOrEmpty(false), arrayOrOptional(true, { size: 1.5 }), arrayOrOptional(false, { size: 1.5 }));
class Point { readonly x: bigint; constructor(x: bigint) { this.x = x; } }
const pointOrEmpty = (b: boolean) => b ? new Point(1) : {};
console.log(match(pointOrEmpty(true), (p: Point) => p.x, _ => "empty"), match(pointOrEmpty(false), (p: Point) => p.x, _ => "empty"));

// Identical types are merged, however they are written.
export const points = [{ x: 1.5, y: 2.5 }, { x: 3.5, y: 4.5 }, { y: 5.5, x: 6.5 }];
export const merged = (b: boolean, first: { x: bigint; y: string }, second: { y: string; x: bigint }) => b ? first : second;

// Literals stay next to their base type.
export const oneOrCount = (b: boolean, count: bigint) => b ? 1 : count;
export const nameOrText = (b: boolean, text: string) => b ? "name" : text;
console.log(oneOrCount(true, 2), oneOrCount(false, 2), nameOrText(true, "text"), nameOrText(false, "text"));

// `v ?? w` with a primitive or an array on the left, and a `{}` from a parameter, a rest element and a generic function.
const orGiven = (name: string | undefined, none: {}) => name ?? none;
const numberOrRest = (n: bigint | undefined, { id, ...rest }: { id: bigint }) => n ?? rest;
const genericOrEmpty = <T>(v: T | undefined, w: {}) => v ?? w;
const flag = (b: boolean | undefined, w: {}) => b ?? w;
const half = (n: double | undefined, w: {}) => n ?? w;
const numbers = (n: bigint[] | undefined, w: {}) => n ?? w;
console.log(orGiven("Ann", {}), orGiven(undefined, {}), numberOrRest(2, { id: 1 }), genericOrEmpty("a", {}), flag(true, {}), half(1.5, {}), numbers([1], {}));
