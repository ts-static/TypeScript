//// [tests/cases/static/staticSpreadMovesErrors.ts] ////

//// [staticSpreadMovesErrors.ts]
// An element after the spread of an optional one can move to its place, so the literal doesn't have the type of the parts.
type A = [string?];
type B = [bigint?];

const a1 = (a: A, b: B): [string?, bigint?] => [...a, ...b];
const a2 = (a: A): [string | undefined, bigint] => [...a, 1];
const a3 = (a: A, b: bigint[]): [string?, ...bigint[]] => [...a, ...b];
const a4 = (a: A, b: [bigint, ...boolean[]]): [string | undefined, bigint, ...boolean[]] => [...a, ...b];
const a5 = (a: A, b: B): string | undefined => ([...a, ...b] as const)[0];

// Types
const b1 = (v: [...A, ...B]): [string?, bigint?] => v;
const b2 = (v: [...A, bigint]): string | undefined => v[0];
const b3 = (v: [...A, ...bigint[]]): string | undefined => v[0];
const b4 = (v: [...A, ...bigint[], boolean]): string | undefined => v[0];
const b5 = (...values: [...A, ...B]): string | undefined => values[0];

// Generic code
type Join<X extends (string | bigint | undefined)[], Y extends (string | bigint | undefined)[]> = [...X, ...Y];
const c1 = (v: Join<A, B>): [string?, bigint?] => v;
const c2 = <T extends bigint[]>(a: A, t: T): [string?, ...T] => [...a, ...t];
const c3 = <T extends bigint[]>(v: [...A, ...T]): string | undefined => v[0];
const c4 = (v: Join<A, [bigint]>): string | undefined => v[0];

// A function would need another label at its new place.
type F = (x: bigint) => bigint;
type G = (x: string) => string;
const d1 = (a: [F?], b: [G?]) => [...a, ...b] as const;
const d2 = (a: [F, ...F[]], b: G[]): [F, ...(F | G)[]] => [...a, ...b];
const d3 = <T>(a: [T?], b: [F?]) => [...a, ...b] as const;


//// [staticSpreadMovesErrors.js]
const a1 = (a, b) => [...a, ...b];
const a2 = (a) => [...a, 1n];
const a3 = (a, b) => [...a, ...b];
const a4 = (a, b) => [...a, ...b];
const a5 = (a, b) => [...a, ...b][0];
// Types
const b1 = (v) => v;
const b2 = (v) => v[0];
const b3 = (v) => v[0];
const b4 = (v) => v[0];
const b5 = (...values) => values[0];
const c1 = (v) => v;
const c2 = (a, t) => [...a, ...t];
const c3 = (v) => v[0];
const c4 = (v) => v[0];
const d1 = (a, b) => [...a, ...b];
const d2 = (a, b) => [...a, ...b];
const d3 = (a, b) => [...a, ...b];
export {};
