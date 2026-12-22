//// [tests/cases/static/staticConversionUnsupported.ts] ////

//// [staticConversionUnsupported.ts]
// Conversions that need several views of a value, or depend on a type parameter, are errors for now.

interface X { x: number; }

const o = { x: 1, y: "s" };

// Views.
const a: { x: number } | { y: string } = o;
const b = (v: { x: number; y: string; z: number }): X | { x: number; z: number } => v;
const c = (v: { x: number; a: string } | { y: number; b: string }): X | { y: number } => v;
const d = (f: ((v: X) => number) | ((v: { x: number; y: string }) => number)): number => f(o);

// Type parameters.
const e = <T>(v: T | { x: 1; y: 2 }): T | { x: 1 } => v;
const f = <T extends { f: (v: { x: number; y: string }) => number }>(v: T): number => v.f(o);
const g = <T extends X>(v: T): { x: number; y?: number } => v;
const h = <T extends { f: (v: X) => number }>(v: T): { f: (v: X) => number } => v;
const i = <T extends X>(v: T): { [K in keyof T]?: T[K] } => v;

// Different kinds of values.
const j: { length: number } = "text";
const k: { length: number } = [1];
const l: {} = () => 1;

// Types that grow without end.
interface Grow<T> { value: T; next?: Grow<{ inner: T }>; }
interface Longer<T> { value: T; more: string; next?: Longer<{ inner: T }>; }
const m = (v: Longer<string>): Grow<string> => v;

export {};


//// [staticConversionUnsupported.js]
// Conversions that need several views of a value, or depend on a type parameter, are errors for now.
const o = { x: 1, y: "s" };
// Views.
const a = o;
const b = (v) => v;
const c = (v) => v;
const d = (f) => f(o);
// Type parameters.
const e = (v) => v;
const f = (v) => v.f(o);
const g = (v) => v;
const h = (v) => v;
const i = (v) => v;
// Different kinds of values.
const j = "text";
const k = [1];
const l = () => 1;
const m = (v) => v;
export {};
