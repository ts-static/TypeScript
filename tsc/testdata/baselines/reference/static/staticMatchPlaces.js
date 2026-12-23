//// [tests/cases/static/staticMatchPlaces.ts] ////

//// [a.ts]
export const imported: string | double = "imported";
export const get = (v: string | double) => v;
//// [b.ts]
import { get, imported } from "./a.js";
interface X { x: double; }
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
console.log(match((v), (s: string) => s, rest => "rest"), match(v ? { x: 1.0 } : undefined, (o: X) => o.x, rest => 0.0));
console.log(match((a: double) => a + 1.0, (f: (a: double) => double) => f(1.0)), match([1.0, 2.0], ([a, b]: double[]) => b));
const optional = (o: { v?: X } | undefined) => match(o?.v, ({ x }: X) => x, rest => rest);
console.log(optional({ v: { x: 1.0 } }), optional({}), optional(undefined));

// Results without a value, and handlers that don't return.
const nothing = match(v, (s: string) => {}, rest => {});
console.log(nothing);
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


//// [a.js]
export const imported = "imported";
export const get = (v) => v;
//// [b.js]
import { get, imported } from "./a.js";
const v = get("text");
const id = (v) => v;
console.log((rest => rest)(imported), (v_1 => typeof v_1 === "string" ? ((s) => imported)(v_1) : (d => d)(v_1))(get(1.5)));
// The expected type of the call is that of the results.
const f = typeof v === "string" ? ((s) => o => ({ x: o.x + o.y }))(v) : (rest => o => ({ x: 0.0 }))(v);
console.log(f({ x: 1.0, y: 2.0 }));
const tuple = __convert_1(typeof v === "string" ? ((s) => ["a", 1n])(v) : (rest => ["b", 2.0])(v));
const literal = typeof v === "string" ? ((s) => "a")(v) : (rest => "b")(v);
console.log(tuple, literal);
const doubles = Number(typeof v === "string" ? ((s) => 1n)(v) : (rest => 2.5)(v));
console.log(doubles);
const mixed = (v) => typeof v === "string" ? ((s) => 1n)(v) : (rest => 2.5)(v);
console.log(mixed("s"), mixed(1.0));
console.log(id(typeof v === "string" ? ((s) => ({ s }))(v) : (rest => ({ s: "rest" }))(v)), id(typeof v === "string" ? __convert_3(((s) => ({ x: 1.0, s }))(v)) : (rest => ({ x: rest }))(v)));
const { s } = typeof v === "string" ? ((s) => ({ s }))(v) : (rest => ({ s: "rest" }))(v);
const [first] = typeof v === "string" ? ((s) => [s, s])(v) : (rest => [])(v);
console.log(s, first);
// Values.
console.log((v_2 => v_2 === true ? ((yes) => "yes")(v_2) : (no => "no")(v_2))(v === "text"));
console.log(typeof v === "string" ? ((s) => s)(v) : (rest => "rest")(v), (v_3 => typeof v_3 === "object" ? ((o) => o.x)(v_3) : (rest => 0.0)(v_3))(v ? { x: 1.0 } : undefined));
console.log((v_4 => ((f) => f(1.0))(v_4))((a) => a + 1.0), (v_5 => (([a, b]) => b)(v_5))([1.0, 2.0]));
const optional = (o) => (v_6 => typeof v_6 === "object" ? (({ x }) => x)(v_6) : (rest => rest)(v_6))(o?.v);
console.log(optional({ v: { x: 1.0 } }), optional({}), optional(undefined));
// Results without a value, and handlers that don't return.
const nothing = typeof v === "string" ? ((s) => { })(v) : (rest => { })(v);
console.log(nothing);
const panics = (v) => typeof v === "string" ? ((s) => s)(v) : (rest => { throw "no value"; })(v);
console.log(BigInt(panics("a").length));
const returned = (v) => typeof v === "string" ? ((s) => { console.log(s); })(v) : (rest => console.log("rest"))(v);
returned("returned");
// Parentheses, comments and handlers in handlers.
const nested = (a, b) => typeof a === "string" ? 
// The first one.
((a) => typeof b === "string" ? ((b) => a + b)(b) : (/* the rest */ b => a)(b))(a) : (a => typeof b === "string" ? ((b) => b)(b) : (b => "none")(b))(a);
console.log(nested("a", "b"), nested("a", 1.0), nested(1.0, "b"), nested(1.0, 1.0));
if (typeof v === "string" ? ((s) => true)(v) : (rest => false)(v))
    console.log("if");
for (const c of typeof v === "string" ? ((s) => [s])(v) : (rest => [])(v))
    console.log(c);
for (const item of ["a", 1.0]) {
    const text = typeof item === "string" ? ((s) => s)(item) : (d => "number")(item);
    if (text === "a")
        continue;
    typeof item === "string" ? ((s) => { })(item) : (d => console.log(text, d))(item);
}
const { length } = { length: typeof v === "string" ? ((s) => BigInt(s.length))(v) : (rest => 0n)(v) };
console.log(length, `${typeof v === "string" ? ((s) => s)(v) : (rest => "rest")(v)}`, -(v_7 => (d => d)(v_7))(1.5));
// Narrowing outside the call also holds in the handlers, and the call doesn't narrow.
const narrowed = (a, b) => {
    if (a === undefined || b === undefined)
        return "none";
    return typeof a === "string" ? ((s) => b.x)(a) : (d => b.x + d)(a);
};
console.log(narrowed(1.0, { x: 1.0 }));
function __convert_1(v) {
    return v["0"] === "a" ? __convert_2(v) : v;
}
function __convert_2(v) {
    return v.map((e, i) => i === 1 ? Number(e) : e);
}
function __convert_3(v) {
    return { x: v.x };
}
