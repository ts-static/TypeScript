// A read from a union includes `undefined` if some member has the property or element only by its index signature.
type Named = { name: string } | { [key: string]: string };
type Kind = { kind: "a"; name: string } | { [key: string]: string };
type Names = [string] | string[];

const read = (v: Named): string | undefined => v.name;
console.log(read({ name: "x" }), read({}), read({ other: "x" }));

const orElse = (v: Named): string => v.name === undefined ? "none" : v.name;
const withDefault = ({ name = "none" }: Named): string => name;
const firstOr = ([first = "none"]: Names): string => first;
console.log(orElse({ name: "x" }), orElse({}), withDefault({ name: "x" }), withDefault({}), firstOr(["x"]), firstOr([]));

// A property tells the members apart, but the dictionary can have it too.
const byKind = (v: Kind): string => v.kind === "a" ? v.name ?? "none" : v.kind === undefined ? "no kind" : v.kind;
const some: { [key: string]: string } = { kind: "a" };
console.log(byKind({ kind: "a", name: "x" }), byKind(some), byKind({}), byKind({ kind: "b" }));

const chain = (v: { inner?: Names }): string => v.inner?.[0] ?? "none";
console.log(chain({}), chain({ inner: [] }), chain({ inner: ["x"] }));

// What was read is converted if it is there.
type Point = { x: bigint; y: bigint };
const converted = (v: { point: Point } | { [key: string]: Point }): { x: bigint } | undefined => v.point;
const inPattern = ({ point }: { point: Point } | { [key: string]: Point }): { p?: { x: bigint } } => ({ p: point });
console.log(converted({ point: { x: 1, y: 2 } }), converted({}), inPattern({ point: { x: 1, y: 2 } }), inPattern({}));

const generic = <T extends Named>(v: T): string | undefined => v.name;
const genericFirst = <T extends Names>(v: T): string => v[0] ?? "none";
const byKey = <T, K extends keyof T>(v: T, key: K): T[K] => v[key];
console.log(generic({ name: "x" }), generic<Named>({}), genericFirst<[string]>(["x"]), genericFirst<Names>([]), byKey<Named, "name">({}, "name"));

// If every member certainly has the property or element, the type has no `undefined`.
const known = (v: { name: string; age: bigint } | { name: string; [key: string]: string }): string => v.name;
const certain = (v: [string] | [string, bigint] | [string, ...bigint[]]): string => v[0];
const certainPattern = ([first]: [string] | [string, bigint] | [string, ...bigint[]]): string => first;
const inTuple = (v: [...string[], string] | [string, bigint]): string => v[0];
const length = (v: Names): bigint => v.length;
console.log(known({ name: "x", other: "y" }), certain(["x"]), certain(["x", 1]), certain(["x", 1, 2]), certainPattern(["x", 1]), inTuple(["x", 1]), length([]));
