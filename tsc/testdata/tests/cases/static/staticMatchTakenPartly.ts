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
