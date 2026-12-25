// Every value of `{ x: … }` fits `{ y?: 1.5 }`, but TypeScript doesn't assign one to the other. In a version of a generic function,
// the value becomes the member that it fits, as in a function that isn't generic. The labels in `S` depend on the version.

type S<T> = { x: { x: T } | [T]; z: null };
type Q = { x: double } | { y?: 1.5; z?: 1.5 };
const generic = <T>(v: S<T> | { x: { y: double } | double }) => match(v, (q: Q) => q, rest => "rest");
const written = (v: S<string> | { x: { y: double } | double }) => match(v, (q: Q) => q, rest => "rest");
console.log(generic<string>({ x: { y: 2.0 } }), generic<string>({ x: ["s"], z: null }));
console.log(written({ x: { y: 2.0 } }), written({ x: ["s"], z: null }));

// The same for a value of type T.
type O = { y?: undefined; z?: 1.5 };
const constrained = <T extends O, U>(v: T | S<U>) => match(v, (q: Q) => q, rest => "rest");
type A = { y?: undefined; x: { w: double } | double };
console.log(constrained<A, string>({ x: { w: 1.5 } }), constrained<A, string>({ x: ["s"], z: null }));

// One property decides which member a value fits.
const byKind = <T>(v: S<T> | { k: "a" | "b"; w: double }) => match(v, (q: { k: "a" } | { k: "b"; w: double }) => q, rest => "rest");
console.log(byKind<string>({ k: "a", w: 1.5 }), byKind<string>({ k: "b", w: 1.5 }), byKind<string>({ x: ["s"], z: null }));

export {};
