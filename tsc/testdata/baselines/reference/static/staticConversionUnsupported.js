//// [tests/cases/static/staticConversionUnsupported.ts] ////

//// [staticConversionUnsupported.ts]
// Conversions that depend on a type parameter, or on the member that a function belongs to, are errors for now.

interface X { x: double; }

const o = { x: 1.0, y: "s" };

// The type of a function can't be seen in its value.
const a = (v: { x: double; f: () => string } | { x: double; f: () => double }): { x: double; f: () => double } | { x: double } => v;
const b = (v: (() => string) | (() => double)): (() => string) | (() => void) => v;
const d = (f: ((v: X) => double) | ((v: { x: double; y: string }) => double)): double => f(o);

// Type parameters.
const e = <T>(v: T | { x: 1; y: 2 }): T | { x: 1 } => v;
const f = <T extends { f: (v: { x: double; y: string }) => double }>(v: T): double => v.f(o);
const g = <T extends X>(v: T): { x: double; y?: double } => v;
const h = <T extends { f: (v: X) => double }>(v: T): { f: (v: X) => double } => v;
const i = <T extends X>(v: T): { [K in keyof T]?: T[K] } => v;

// Arguments that are converted together, because the type of one can decide how another is converted.
type Pair = [kind: "a", value: X] | [kind: "b", value?: string];
const n = (f: (...args: Pair) => void): (kind: "a", value: { x: double; y: string }) => void => f;
const p = (f: (...args: Pair) => void): (kind: "b") => void => f;
const q = (f: (...args: Pair) => string): (kind: "b", value: string) => void => f;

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
// Conversions that depend on a type parameter, or on the member that a function belongs to, are errors for now.
const o = { x: 1.0, y: "s" };
// The type of a function can't be seen in its value.
const a = (v) => v;
const b = (v) => v;
const d = (f) => f(o);
// Type parameters.
const e = (v) => v;
const f = (v) => v.f(o);
const g = (v) => v;
const h = (v) => v;
const i = (v) => v;
const n = (f) => f;
const p = (f) => f;
const q = (f) => f;
// Different kinds of values.
const j = "text";
const k = [1.0];
const l = () => 1.0;
const m = (v) => v;
export {};
