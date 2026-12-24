//// [tests/cases/static/staticMatchTakenPartly.ts] ////

//// [staticMatchTakenPartly.ts]
// These handlers look similar to earlier ones, but some values still reach them.

const literal = (v: string) => match(v, (o: "a" | "b") => 1, (o: "b" | "c") => 2, rest => 3);
console.log(literal("b"), literal("c"));

const wider = (v: { x: string; y: string }) => match(v, (o: { x: "a"; y: "b" }) => 1, (o: { x: "a"; y: string }) => 2, rest => 3);
console.log(wider({ x: "a", y: "b" }), wider({ x: "a", y: "c" }));

const crossed = (v: { x: string; y: string }) => match(v, (o: { x: "a"; y: "a" }) => 1, (o: { x: "b"; y: "b" }) => 2, (o: { x: "a" | "b"; y: "a" | "b" }) => 3, rest => 4);
console.log(crossed({ x: "a", y: "a" }), crossed({ x: "b", y: "b" }), crossed({ x: "a", y: "b" }));

// The value can have a `y` of another type, which the second handler doesn't mention.
const undeclared = (v: { x: string; y: string | double }) => match(v, (o: { x: "a"; y?: string }) => 1, (o: { x: "a" }) => 2, rest => 3);
console.log(undeclared({ x: "a", y: "b" }), undeclared({ x: "a", y: 1.5 }));

const undeclaredInside = (v: { o: { x: string; y: string | double } }) => match(v, (o: { o: { x: "a"; y?: string } }) => 1, (o: { o: { x: "a" } }) => 2, rest => 3);
console.log(undeclaredInside({ o: { x: "a", y: "b" } }), undeclaredInside({ o: { x: "a", y: 1.5 } }));

const missing = (v: { x: string; y?: string }) => match(v, (o: { x: "a"; y: string }) => 1, (o: { x: "a"; y?: string }) => 2, rest => 3);
console.log(missing({ x: "a", y: "b" }), missing({ x: "a" }));

const lengths = (v: string[]) => match(v, (o: ["a"]) => 1, (o: ["a", ...string[]]) => 2, rest => 3);
console.log(lengths(["a"]), lengths(["a", "b"]));

// The literal `1` converts to a `double`, but isn't one.
const numbers = (v: { x: bigint | double; y: string }) => match(v, (o: { x: double; y: "a" }) => 1, (o: { x: 1; y: "a" }) => 2, rest => 3);
console.log(numbers({ x: 1.0, y: "a" }), numbers({ x: 1, y: "a" }));

// A function without parameters fits the first type, but the value has a function with an
// optional one, which doesn't.
type Optional = { x: string; f: (s?: string) => string };
const functions = (v: Optional) => match(v, (o: { x: "a"; f: (d: double) => string } | { x: "c" }) => 1, (o: { x: "a"; f: () => string }) => 2, rest => 3);
const optional: Optional = { x: "a", f: (s?: string) => "f" };
console.log(functions(optional));

// A pattern takes members by their declared properties, not every value that has them.
const pattern = (v: { kind: "a"; x: string } | { kind: string; y: string }) => match(v, ({ x }) => 1, (o: { kind: "b" }) => 2, rest => 3);
console.log(pattern({ kind: "b", y: "" }));

const generic = <T extends string | double>(v: T) => match(v, (o: "a") => 1, (o: "a" | "b") => 2, rest => 3);
console.log(generic("a"), generic("b"), generic(1.5));

export {};


//// [staticMatchTakenPartly.js]
// These handlers look similar to earlier ones, but some values still reach them.
const literal = (v) => v === "a" || v === "b" ? ((o) => 1n)(v) : v === "b" || v === "c" ? ((o) => 2n)(v) : (rest => 3n)(v);
console.log(literal("b"), literal("c"));
const wider = (v) => v.x === "a" && v.y === "b" ? ((o) => 1n)(v) : v.x === "a" ? ((o) => 2n)(v) : (rest => 3n)(v);
console.log(wider({ x: "a", y: "b" }), wider({ x: "a", y: "c" }));
const crossed = (v) => v.x === "a" && v.y === "a" ? ((o) => 1n)(v) : v.x === "b" && v.y === "b" ? ((o) => 2n)(v) : (v.x === "a" || v.x === "b") && (v.y === "a" || v.y === "b") ? ((o) => 3n)(v) : (rest => 4n)(v);
console.log(crossed({ x: "a", y: "a" }), crossed({ x: "b", y: "b" }), crossed({ x: "a", y: "b" }));
// The value can have a `y` of another type, which the second handler doesn't mention.
const undeclared = (v) => v.x === "a" && typeof v.y === "string" ? ((o) => 1n)(v) : v.x === "a" ? ((o) => 2n)(__convert_1(v)) : (rest => 3n)(v);
console.log(undeclared({ x: "a", y: "b" }), undeclared({ x: "a", y: 1.5 }));
const undeclaredInside = (v) => v.o.x === "a" && typeof v.o.y === "string" ? ((o) => 1n)(v) : v.o.x === "a" ? ((o) => 2n)(__convert_2(v)) : (rest => 3n)(v);
console.log(undeclaredInside({ o: { x: "a", y: "b" } }), undeclaredInside({ o: { x: "a", y: 1.5 } }));
const missing = (v) => v.x === "a" && typeof v.y === "string" ? ((o) => 1n)(v) : v.x === "a" ? ((o) => 2n)(v) : (rest => 3n)(v);
console.log(missing({ x: "a", y: "b" }), missing({ x: "a" }));
const lengths = (v) => v.length > 0 && v.length <= 1 && v["0"] === "a" ? ((o) => 1n)(v) : v.length > 0 && v["0"] === "a" ? ((o) => 2n)(v) : (rest => 3n)(v);
console.log(lengths(["a"]), lengths(["a", "b"]));
// The literal `1` converts to a `double`, but isn't one.
const numbers = (v) => typeof v.x === "number" && v.y === "a" ? ((o) => 1n)(v) : v.x === 1n && v.y === "a" ? ((o) => 2n)(v) : (rest => 3n)(v);
console.log(numbers({ x: 1.0, y: "a" }), numbers({ x: 1n, y: "a" }));
const functions = (v) => v.x === "c" ? ((o) => 1n)(__convert_4(v)) : v.x === "a" ? ((o) => 2n)(__convert_5(v)) : (rest => 3n)(v);
const optional = { x: "a", f: (s) => "f" };
console.log(functions(optional));
// A pattern takes members by their declared properties, not every value that has them.
const pattern = (v) => Object.hasOwn(v, "x") ? (({ x }) => 1n)(v) : v.kind === "b" ? ((o) => 2n)(__convert_7(v)) : (rest => 3n)(v);
console.log(pattern({ kind: "b", y: "" }));
const generic = (v) => v === "a" ? ((o) => 1n)(v) : v === "a" || v === "b" ? ((o) => 2n)(v) : (rest => 3n)(v);
console.log(generic("a"), generic("b"), generic(1.5));
function __convert_1(v) {
    return { x: v.x };
}
function __convert_2(v) {
    return { o: __convert_3(v.o) };
}
function __convert_3(v) {
    return { x: v.x };
}
function __convert_4(v) {
    return { x: v.x };
}
function __convert_5(v) {
    return { x: v.x, f: __convert_6(v.f) };
}
function __convert_6(f) {
    return () => f();
}
function __convert_7(v) {
    return { kind: v.kind };
}
export {};
