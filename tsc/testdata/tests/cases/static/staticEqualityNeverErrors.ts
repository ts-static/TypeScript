// @static: true

// A comparison is an error if the two values can never be equal, also because of a part.

type Point = { x: double; y: double };
const a = (draft: { note?: string }, sent: { note: double }): boolean => draft === sent;
const b = (p: { note: string }, q: { note: undefined }): boolean => p === q;
const c = (p: { note: string }, q: { note: null }): boolean => p === q;
const d = (p: [null], q: [undefined]): boolean => p === q;
const e = (p: { list: [] }, q: { list: [string, ...string[]] }): boolean => p === q;
const f = (p: { draft: { note?: string } }[], q: [{ draft: { note: double } }]): boolean => p === q;
const g = (p: { [key: string]: string }, q: { note: double | null }): boolean => p === q;
const h = (p: string, q: double | undefined): boolean => p === q;
const i = (p: { note: string } | string, q: { note: undefined } | double): boolean => p === q;
const j = (p: [string, ...string[], 1], q: [...string[], "a"]): boolean => p === q;
const k = <T extends string[]>(p: ["a", ...T], q: ["b"]): boolean => p === q;

// The constraint rules it out, whatever the type argument is.
const l = <T extends Data & Point>(p: T, q: { x: double }): boolean => p === q;
const m = <T extends Data & Point>(p: T, q: { x: string; y: double }): boolean => p === q;
const n = <T extends Data & { note?: string }>(p: T, q: { note: double }): boolean => p === q;
const o = <T extends Data & { kind: "a" }, U extends Data & { kind: "b" }>(p: T, q: U): boolean => p === q;
const p = <T extends string>(p: T, q: { text: string }): boolean => p === q;
const q = <T extends {}>(p: T, q: double): boolean => p === q;
const r = <T extends Data>(p: T, q: () => double): boolean => p === q;
const s = <T extends Data & Point>(p: T[], q: [{ x: string }]): boolean => p === q;
const t = <T extends Data & Point>(p: { place: T }, q: { place: undefined }): boolean => p === q;
// The value of a type parameter isn't a literal, so it doesn't widen.
const u = <T extends Data & { x: 1 }>(p: T, q: { x: double }): boolean => p === q;

// The last values of two such chains are always different.
type Chain = { name: string; next: Chain | undefined };
type Other = { name: string; next: Other | null };
const v = (p: Chain, q: Other): boolean => p === q;

// `===` needs `Data` if both can have a function in a property that the constraint doesn't declare.
const w = <T extends Point>(p: T, q: { x: double; y: double; run?: () => double }): boolean => p === q;
const x = <T extends Point, U extends Point>(p: T, q: U): boolean => p === q;
