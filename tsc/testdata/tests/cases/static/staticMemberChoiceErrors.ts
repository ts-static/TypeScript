// It is an error if a later member of a union that could also take a value would keep something that is lost.
// See docs/ts-static/member-choice.md and ADR 0004.

// @module: esnext

export {};

type Titled = { title: string };
type Numbered = { title?: string; id: bigint };
type Draft = Titled | Numbered;
type Full = { title: string; id: bigint };
const full: Full = { title: "Go", id: 7 };

// Every place where a value meets the union.
const direct: Draft = full;
const literal: Draft = { title: "Go", id: 7 };
const box: { item: Draft } = { item: full };
const list: Draft[] = [full];
const tuple: [Draft] = [full];
const entries: { [key: string]: Draft } = { a: full };
const lists: Titled[] | Numbered[] = [full];
const returned = (): Draft => full;
const twoReturns = (b: boolean): Draft => { if (b) return full; return { title: "x" }; };
const keep = (d: Draft) => d;
keep(full);
const branch = (b: boolean): Draft => b ? full : { title: "x" };
const operand = (v: Full | undefined): Draft => v ?? { title: "x" };
const handled = (v: Full | string) => match(v, (d: Draft) => d, _ => "text");
const result = (v: Full | string): Draft => match(v, (s: string) => ({ title: s }), rest => rest);
class Shelf { readonly item: Draft; constructor(item: Draft) { this.item = item; } }
new Shelf(full);

// Functions that are passed on.
const kindOfFull: (d: Full) => string = (d: Draft) => "draft";
const kind = (d: Draft) => "draft";
const kindLater: (d: Full) => string = kind;
[full].map(keep);
const makeFull = () => full;
const make: () => Draft = makeFull;

// Nothing is lost, or no later member would keep it.
const typed: Numbered = full;
const fine: Draft = typed;
const swapped: Numbered | Titled = full;
const plain: Titled = full;
const titled: Draft = { title: "x" };
const amount: double | bigint = 3;

// Each member keeps something that the other one loses.
const found: { id: bigint } | { name: string; city: string } = { id: 1, name: "Ann", city: "Graz" };
type A = { x: 1; y?: string };
type B = { x: 1; z?: string };
const joined = (b: boolean, first: A, second: B) => b ? first : second;
const both = (): A | B => ({ x: 1, y: "y", z: "z" });
const a: A = { x: 1 };
const b: B = { x: 1 };
const either = joined(true, a, b);
const passed = (v: { x: 1; y: string; z: string }, f: (v: typeof either) => string) => f(v);

// The entries of a dictionary, a union of literals, a number that changes, and parts that are deeper.
const texts: { a: string } | { [key: string]: string } = { a: "1", b: "2" };
type Status = { kind: "ok" } | { kind: "ok" | "error"; message: string };
const status: Status = { kind: "ok", message: "fine" };
const point: { x: double } | { x: bigint; y: string } = { x: 3, y: "y" };
type Tree = { label: string } | { label?: string; kids: Tree[] };
type Named = { label: string; kids: Named[] };
const root: Named = { label: "root", kids: [{ label: "leaf", kids: [] }] };
const tree: Tree = root;

type Outer = { v: Titled; w: string } | { v: Numbered; w?: string };
const outer: Outer = { v: full, w: "w" };

// A record that is split by its literals.
type Split = { kind: "a"; x: bigint } | { kind: "b"; x: bigint } | { kind: "a"; x?: bigint; y: string };
const split = (v: { kind: "a" | "b"; x: bigint; y: string }): Split => v;

// Types that grow.
type Deep<T> = { v: { title: T } | { title?: T; id: bigint }; n?: Deep<T[]> };
type Exact<T> = { v: { title: T; id: bigint }; n?: Exact<T[]> };
const deep = (exact: Exact<string>): Deep<string> => exact;

// A function loses a property of its result, a property of an argument, or a way to call it.
const load: (() => Titled) | (() => Numbered) = makeFull;
const describe = (d: { title?: string; id?: bigint }) => `${d.title ?? "none"} ${d.id ?? "none"}`;
const handler: ((d: Titled) => string) | ((d: Numbered) => string) = describe;
const silent = () => "silent";
const listener: ((name: string) => string) | ((count: bigint) => string) = silent;
const optional = (a: string, b?: bigint) => a;
const arguments2: ((a: string) => string) | ((a: string, b: bigint) => bigint | string) = optional;
const discarded: ((a: string) => void) | ((a: bigint) => string) = silent;
const fineFunction: ((name: string) => string) | bigint = silent;

// Generic code: the types that are known where the conversion is written decide.
const orNumbered = <T>(v: T): T | Numbered => full;
const orDraft = <T>(v: T): T | Draft => full;
const withItem = <T>(item: T): { a: string } | { a?: string; item: T } => ({ a: "a", item });
const constrained = <T extends Full>(v: T): Draft => v;
const same = <T>(v: T): T => v;
same<Draft>(full);
const apply = <T>(v: T, f: (v: T) => string) => f(v);
apply(full, kind);
const known = <T>(v: T) => match(v, (_: null) => "none", rest => rest);
known<Draft | null>(full);

// A declared type and a parameter still can't have members that convert to each other, or to an earlier one.
type Declared = A | B;
const parameter = (v: A | B) => v;
const variable: A | B = { x: 1 };
const handlerOf = (v: A | string) => match(v, (r: A | B) => "record", _ => "text");
type Late = Titled | Full;
type Returned = () => A | B;
const written = (b: boolean, first: A, second: B): A | B => b ? first : second;
