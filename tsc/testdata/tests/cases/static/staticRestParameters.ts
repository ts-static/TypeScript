// Functions that convert to a type with a rest parameter. A parameter that takes its value from there is `undefined` if it is missing.
type F = (...r: string[]) => string;
type R = string | undefined;
const show = (f: F): void => console.log(f(), f("x"), f("x", "y"));
show(() => "none");
show((x?: string) => x ?? "-");
show((x: string | undefined, y: string | undefined) => `${x ?? "-"}${y ?? "-"}`);
show(x => x ?? "-");
show((x, y = "d") => `${x ?? "-"}${y}`);
show((x = "a", y: string = "d") => `${x}${y}`);
show((...r) => r.join("+"));
show((x, ...r) => `${x ?? "-"}${r.join("+")}`);
show((x?: string, ...r: string[]) => `${x ?? "-"}${r.join("+")}`);
const id: (...r: string[]) => R = <T>(x: T): T => x;
const first: (...r: string[]) => R = <T>(...x: T[]): T | undefined => x[0];
const pair: (...r: string[]) => R[] = <T>(x: T, y: T): T[] => [x, y];
console.log(id(), id("x"), first(), first("x"), pair("x"));
const fixed: (x: string, ...r: string[]) => string = (x: string) => x;
const fixed2: (x: string, ...r: string[]) => string = (x, y) => y ?? x;
console.log(fixed("a", "b"), fixed2("a"), fixed2("a", "b"));
const tuple: (...r: [string, ...string[]]) => string = (x, y) => y ?? x;
console.log(tuple("a"), tuple("a", "b"));
const tupleOnly: (...r: [string, string]) => string = (x: string, y: string) => y;
const tupleOptional: (...r: [string, string?]) => string = (x, y) => y ?? x;
console.log(tupleOnly("a", "b"), tupleOptional("a"));
const generic = <T extends string[]>(...r: T): string => r.join("+");
const g1 = <T extends string[]>(f: (...r: T) => string, ...r: T): string => f(...r);
console.log(g1((x: string, y: string) => y, "a", "b"), g1((x, y) => y, "a", "b"), g1(() => "none"));
type P = { a: bigint; b: bigint };
const rec: (...r: P[]) => { a: bigint } | undefined = (x?: { a: bigint }) => x;
console.log(rec(), rec({ a: 1, b: 2 }));
const cb: (f: (x: string | undefined) => string) => string = (g: F) => g("q");
console.log(cb(x => x ?? "-"));

// Functions as arguments, versions and labels
type S = () => string;
type B = () => bigint;
const name = (f: S | B | undefined): string => match(f, (g: S) => "S " + g(), (g: B) => `B ${g()}`, (u: undefined) => "none");
const labels: (...r: B[]) => string = (f?: S | B) => name(f);
const inferred: (...r: (S | B)[]) => string = f => name(f);
const version = <T>(f: (...r: T[]) => T | undefined, x: T): (T | undefined)[] => [f(), f(x)];
console.log(labels(), labels(() => 1), inferred(), inferred(() => "s"), version<B>(f => f, () => 1).map(name), version((x?: bigint) => x, 5));

// Conditional types and constraints use the same rule.
type Handles<H> = H extends F ? "yes" : "no";
const yes: Handles<(x?: string) => string> = "yes";
const no: Handles<(x: string) => string> = "no";
const needs = <H extends F>(h: H): string => h();
console.log(yes, no, needs((x?: string): string => x ?? "missing"));

// The function of a class, and a parameter that is a pattern
class C { v: string; constructor(v: string) { this.v = v; } get1(x?: string): string { return this.v + (x ?? "-"); } }
const { get1 } = new C("c");
show(get1);
const pattern: (...r: { a: string }[]) => string = ({ a } = { a: "default" }) => a;
console.log(pattern(), pattern({ a: "x" }));
