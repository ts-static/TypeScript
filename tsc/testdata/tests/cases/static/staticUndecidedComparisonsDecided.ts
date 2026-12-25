// Unions of types that contain ever larger versions of themselves, where the compiler finds out which member takes a value. See
// staticUndecidedComparisons.ts for the errors.

type Nested<T> = { v: T; n?: Nested<T[]> };
type Plain<S> = { v: S; n?: Plain<S> };
type Named<S> = { v: S; w: string; n?: Named<S> };
type Numbered<S> = { n?: Numbered<S[]>; w: bigint; v: S };

// The first member takes nothing, because `w` differs. The comparison finds `n` first, which has no end.
const named: Named<[]> = { v: [], w: "keep" };
const keep = (n: Named<[]>): Numbered<string[]> | Named<[]> => n;
console.log(match(keep(named), (n: { w: bigint }) => "numbered", (n: { w: string }) => n.w));

// The difference is on a level below
type Deep<T> = { v: T extends string[][][] ? bigint : T; n?: Deep<T[]> };
const plain: Plain<string> = { v: "a", n: { v: "b" } };
const deepen = (p: Plain<string>): Deep<string> | Plain<string> => p;
console.log(deepen(plain).v, deepen(plain).n?.v);

// One of the types stays the same on each level
const first = <T extends Nested<string[]>>(t: T): string[] => t.n?.v[0] ?? t.v;
console.log(first<Plain<[]>>({ v: [], n: { v: [] } }));
type Texts = string | Texts[];
const count = (t: Texts): bigint => match(t, (t: string) => 1, (ts: Texts[]) => ts.length);
const sum = <T extends Plain<Texts>>(t: T): bigint => count(t.v) + count(t.n?.v ?? "");
console.log(sum<Nested<string>>({ v: "a", n: { v: ["b", "c", "d"] } }));

// A union as a type argument
type Pair<S, T> = { v: [S, "a"]; n?: Pair<(x: T) => string, S> };
type Wider<S, T> = { v: [S, string]; n?: Wider<(x: T) => string, S> };
const pair = <T extends Wider<string, string>>(t: T): string => t.v[1];
console.log(pair<Pair<string, string>>({ v: ["b", "a"] }));
