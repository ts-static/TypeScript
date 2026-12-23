//// [tests/cases/static/staticMatchUnsupported.ts] ////

//// [staticMatchUnsupported.ts]
// These need the contents of data, labels or versions of generic functions.

const contents = (v: { x: bigint }) => match(v, (o: { x: 1 }) => "one", rest => "other");
const lostProperty = (v: { x: 1; y: string | double } | string) => match(v, (o: { x: 1; y?: string }) => o, rest => rest);
const nothingInCommon = (v: { x: 1 }) => match(v, (o: { y?: string }) => o, rest => rest);
const elements = (v: (string | double)[]) => match(v, (list: string[]) => "strings", rest => "other");
const empty = (v: string[]) => match(v, (list: []) => "empty", rest => "other");
const emptyFits = (v: string[] | double[]) => match(v, (list: string[]) => "strings", rest => "other");
const undefinedIsMissing = (v: { y: 1 } | string) => match(v, (o: { x: string | undefined }) => "x", rest => "other");
const template = (v: string) => match(v, (s: `a${string}`) => "a", rest => "other");
const pattern = (v: { radius: double } | { side: double }) => match(v, ({ radius }) => radius, rest => 0.0);

const primitive = <T>(v: T) => match(v, (s: string) => "string", rest => "other");
const constraint = <T extends string | double>(v: T) => match(v, (s: string) => "string", rest => "other");
const parameter = <T>(v: string | T, w: T) => match(v, (t: T) => "T", rest => "other");
const inside = <T>(v: { x: T } | { x: string; y: string }) => match(v, (o: { x: string }) => "string", rest => "other");
const inFunction = <T>(v: string | (() => string)) => match(v, (f: () => T) => "T", rest => "other");
const missing = <T>(v: { y: T } | string) => match(v, (o: { x: string | undefined }) => "x", rest => "other");
// `T` can be `undefined`, which is the same as a missing property.
const noProperty = <T>(v: { x: T } | { y: T }) => match(v, (o: { x: T }) => o.x, (o: { y: T }) => o.y);
// A type parameter doesn't matter if the types tell the members apart for every T.
const separate = <T>(v: { k: "a"; x: T } | { k: "b"; y: T } | string) => match(v, (s: string) => "string", (a: { k: "a"; x: T }) => "a", rest => rest.k);
const separateKinds = <T>(v: { x: T } | T[] | string | undefined) => match(v, (list: T[]) => list, (o: { x: T }) => o.x, (s: string) => s, rest => rest);
const neverForAnyT = <T>(v: { x: T } | string) => match(v, (list: T[]) => list, rest => rest);

export {};


//// [staticMatchUnsupported.js]
// These need the contents of data, labels or versions of generic functions.
const contents = (v) => match(v, (o) => "one", rest => "other");
const lostProperty = (v) => match(v, (o) => o, rest => rest);
const nothingInCommon = (v) => match(v, (o) => o, rest => rest);
const elements = (v) => match(v, (list) => "strings", rest => "other");
const empty = (v) => match(v, (list) => "empty", rest => "other");
const emptyFits = (v) => match(v, (list) => "strings", rest => "other");
const undefinedIsMissing = (v) => match(v, (o) => "x", rest => "other");
const template = (v) => match(v, (s) => "a", rest => "other");
const pattern = (v) => match(v, ({ radius }) => radius, rest => 0.0);
const primitive = (v) => match(v, (s) => "string", rest => "other");
const constraint = (v) => match(v, (s) => "string", rest => "other");
const parameter = (v, w) => match(v, (t) => "T", rest => "other");
const inside = (v) => match(v, (o) => "string", rest => "other");
const inFunction = (v) => match(v, (f) => "T", rest => "other");
const missing = (v) => match(v, (o) => "x", rest => "other");
// `T` can be `undefined`, which is the same as a missing property.
const noProperty = (v) => match(v, (o) => o.x, (o) => o.y);
// A type parameter doesn't matter if the types tell the members apart for every T.
const separate = (v) => typeof v === "string" ? ((s) => "string")(v) : v.k === "a" ? ((a) => "a")(v) : (rest => rest.k)(v);
const separateKinds = (v) => Array.isArray(v) ? ((list) => list)(v) : typeof v === "object" ? ((o) => o.x)(v) : typeof v === "string" ? ((s) => s)(v) : (rest => rest)(v);
const neverForAnyT = (v) => match(v, (list) => list, rest => rest);
export {};
