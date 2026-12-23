//// [tests/cases/static/staticUnionMissingErrors.ts] ////

//// [staticUnionMissingErrors.ts]
// A record without an optional property has to convert to some member of a union, too.

// Neither member takes `{}`.
const a = (v: { y?: true }): { y: true } | { x: null; y?: string } => v;
const b = (v: { in: { y?: true } }): { in: { y: true } | { x: null; y?: string } } => v;
const c = (v: { y?: true }[]): ({ y: true } | { x: null; y?: string })[] => v;
const d = (v: () => { y?: true }): () => { y: true } | { x: null; y?: string } => v;
const e = (v: { p?: double; q?: undefined }): { p: double | undefined; r?: "a" } | { p?: "c"; q: double } => v;

// Only some values of another property need the missing one.
const f = (v: { k: "a" | "b"; y?: true }): { k: "a"; y: true } | { k: "b"; y?: true } => v;

// Each property alone can be missing, but not both.
const g = (v: { y?: true; z?: true }): { y: true; z?: true } | { y?: true; z: true } => v;

// Some member takes the record without the property, so these are allowed, but not supported yet.
const h = (v: { y?: true }): { y: true } | { y?: string } => v;
const i = (v: { y?: true }): { y: true } | { x: null; y?: string } | { y?: string } => v;
const j = (v: { k: "a" | "b"; y?: true }): { k: "a"; y: true } | { k: "a"; y?: string } | { k: "b"; y?: true } => v;
const k = (v: { y?: undefined; z: string }): { y: undefined } | { y?: true; z: string } => v;

export {};


//// [staticUnionMissingErrors.js]
// A record without an optional property has to convert to some member of a union, too.
// Neither member takes `{}`.
const a = (v) => v;
const b = (v) => v;
const c = (v) => v;
const d = (v) => v;
const e = (v) => v;
// Only some values of another property need the missing one.
const f = (v) => v;
// Each property alone can be missing, but not both.
const g = (v) => v;
// Some member takes the record without the property, so these are allowed, but not supported yet.
const h = (v) => v;
const i = (v) => v;
const j = (v) => v;
const k = (v) => v;
export {};
