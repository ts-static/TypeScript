// `match` in different places, and handlers that depend on the place of the call.
// @filename: a.ts
export const imported: string | double = "imported";
export const get = (v: string | double) => v;
// @filename: b.ts
import { get, imported } from "./a.js";
type X = { x: double };
const v = get("text");
const id = <T>(v: T): T => v;

console.log(match(imported, rest => rest), match(get(1.5), (s: string) => imported, d => d));

// The expected type of the call is that of the results.
const f: (o: { x: double; y: double }) => X = match(v, (s: string) => o => ({ x: o.x + o.y }), rest => o => ({ x: 0.0 }));
console.log(f({ x: 1.0, y: 2.0 }));
const tuple: ["a" | "b", double] = match(v, (s: string) => ["a", 1], rest => ["b", 2.0]);
const literal: "a" | "b" = match(v, (s: string) => "a", rest => "b");
console.log(tuple, literal);
const doubles: double = match(v, (s: string) => 1, rest => 2.5);
console.log(doubles);
const mixed = (v: string | double) => match(v, (s: string) => 1, rest => 2.5);
console.log(mixed("s"), mixed(1.0));
console.log(id(match(v, (s: string) => ({ s }), rest => ({ s: "rest" }))), id<X>(match(v, (s: string) => ({ x: 1.0, s }), rest => ({ x: rest }))));
const { s } = match(v, (s: string) => ({ s }), rest => ({ s: "rest" }));
const [first] = match(v, (s: string) => [s, s], rest => []);
console.log(s, first);

// Values.
console.log(match(v === "text", (yes: true) => "yes", no => "no"));
console.log(match((v), (s: string) => s, rest => "rest"), match(v !== "" ? { x: 1.0 } : undefined, (o: X) => o.x, rest => 0.0));
console.log(match((a: double) => a + 1.0, (f: (a: double) => double) => f(1.0)), match([1.0, 2.0], ([a, b]: double[]) => b));
const optional = (o: { v?: X } | undefined) => match(o?.v, ({ x }: X) => x, rest => rest);
console.log(optional({ v: { x: 1.0 } }), optional({}), optional(undefined));

// Results without a value, and handlers that don't return.
const nothing = match(v, (s: string) => {}, rest => {});
console.log(match(nothing, (u: undefined) => u));
const panics = (v: string | undefined): string => match(v, (s: string) => s, rest => { throw "no value"; });
console.log(panics("a").length);
const returned = (v: string | double): void => match(v, (s: string) => { console.log(s); }, rest => console.log("rest"));
returned("returned");

// Parentheses, comments and handlers in handlers.
const nested = (a: string | double, b: string | double) => match(a,
    // The first one.
    ((a: string) => match(b, (b: string) => a + b, /* the rest */ b => a)),
    a => match(b, (b: string) => b, b => "none"));
console.log(nested("a", "b"), nested("a", 1.0), nested(1.0, "b"), nested(1.0, 1.0));
if (match(v, (s: string) => true, rest => false)) console.log("if");
for (const c of match(v, (s: string) => [s], rest => [])) console.log(c);
for (const item of ["a", 1.0]) {
    const text = match(item, (s: string) => s, d => "number");
    if (text === "a") continue;
    match(item, (s: string) => {}, d => console.log(text, d));
}
const { length } = { length: match(v, (s: string) => s.length, rest => 0) };
console.log(length, `${match(v, (s: string) => s, rest => "rest")}`, -match(1.5, d => d));

// Narrowing outside the call also holds in the handlers, and the call doesn't narrow.
const narrowed = (a: string | double | undefined, b: X | undefined) => {
    if (a === undefined || b === undefined) return "none";
    return match(a, (s: string) => b.x, d => b.x + d);
};
console.log(narrowed(1.0, { x: 1.0 }));
