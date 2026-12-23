//// [tests/cases/static/staticConversionUnsupported.ts] ////

//// [staticConversionUnsupported.ts]
// Conversions that depend on the order of a union, or on a type parameter, are errors for now.

interface X { x: double; }

const o = { x: 1.0, y: "s" };

// The order of a union.
const a: { x: double } | { y: string } = o;
const b: { x: double } | { y: string; x?: double } = o;
const c = (v: { x: double; y: string; z: double }): { x: double; z: double } | { x: double; y: string } | X => v;
const c2 = (v: { x: double; y: string }[]): X[] | { y: string }[] => v;
const c3 = (v: { x: double; y?: string } | { y: string; x?: double }): X | { y: string } => v;
const c4 = (v: { kind: "a"; x: double }): { kind: "a" } | { kind: "a" | "b"; x: double } => v;
const d = (f: ((v: X) => double) | ((v: { x: double; y: string }) => double)): double => f(o);

// Type parameters.
const e = <T>(v: T | { x: 1; y: 2 }): T | { x: 1 } => v;
const f = <T extends { f: (v: { x: double; y: string }) => double }>(v: T): double => v.f(o);
const g = <T extends X>(v: T): { x: double; y?: double } => v;
const h = <T extends { f: (v: X) => double }>(v: T): { f: (v: X) => double } => v;
const i = <T extends X>(v: T): { [K in keyof T]?: T[K] } => v;

// Different kinds of values.
const j: { length: double } = "text";
const k: { length: double } = [1.0];
const l: {} = () => 1.0;

// Types that grow without end.
interface Grow<T> { value: T; next?: Grow<{ inner: T }>; }
interface Longer<T> { value: T; more: string; next?: Longer<{ inner: T }>; }
const m = (v: Longer<string>): Grow<string> => v;

export {};


//// [staticConversionUnsupported.js]
// Conversions that depend on the order of a union, or on a type parameter, are errors for now.
const o = { x: 1.0, y: "s" };
// The order of a union.
const a = o;
const b = o;
const c = (v) => v;
const c2 = (v) => v;
const c3 = (v) => v;
const c4 = (v) => v;
const d = (f) => f(o);
// Type parameters.
const e = (v) => v;
const f = (v) => v.f(o);
const g = (v) => v;
const h = (v) => v;
const i = (v) => v;
// Different kinds of values.
const j = "text";
const k = [1.0];
const l = () => 1.0;
const m = (v) => v;
export {};
