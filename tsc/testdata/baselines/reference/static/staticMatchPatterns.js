//// [tests/cases/static/staticMatchPatterns.ts] ////

//// [staticMatchPatterns.ts]
// A pattern without a type annotation selects the members that declare its properties.

type Shape = { radius: double } | { side: double; name: string } | null;
const area = (v: Shape) => match(v, ({ radius }) => radius * radius * 3.0, ({ side }) => side * side, rest => rest);
console.log(area({ radius: 1.0 }), area({ side: 2.0, name: "square" }), area(null));

const several = (v: { x: string; y: 1 } | { x?: double; z: 1 } | { y: 2 }) => match(v, ({ x, ...others }) => x, ({ y }) => y);
console.log(several({ x: "x", y: 1 }), several({ x: 1.0, z: 1 }), several({ z: 1 }), several({ y: 2 }));
const renamed = (v: Shape) => match(v, ({ side: a, name }) => name, function ({ radius: r = 1.0 }) { return r; }, rest => rest);
console.log(renamed({ radius: 2.0 }), renamed({ side: 1.0, name: "abc" }), renamed(null));
const afterContents = (v: { x: string | double } | { y: double }) => match(v, (o: { x: string }) => o.x, ({ x }) => x + 1.0, ({ y }) => y);
console.log(afterContents({ x: "x" }), afterContents({ x: 1.0 }), afterContents({ y: 5.0 }));
const dictionary = (v: { [key: string]: double } | string) => match(v, ({ a }) => a, s => s);
console.log(dictionary({ a: 1.0 }), dictionary({}), dictionary("s"));

export {};


//// [staticMatchPatterns.js]
// A pattern without a type annotation selects the members that declare its properties.
const area = (v) => v !== null && Object.hasOwn(v, "radius") ? (({ radius }) => radius * radius * 3.0)(v) : v !== null ? (({ side }) => side * side)(v) : (rest => rest)(v);
console.log(area({ radius: 1.0 }), area({ side: 2.0, name: "square" }), area(null));
const several = (v) => v.y === 1n || Object.hasOwn(v, "z") ? (({ x, ...others }) => x)(v) : Number((({ y }) => y)(v));
console.log(several({ x: "x", y: 1n }), several({ x: 1.0, z: 1n }), several({ z: 1n }), several({ y: 2n }));
const renamed = (v) => v !== null && Object.hasOwn(v, "side") ? (({ side: a, name }) => name)(v) : v !== null ? function ({ radius: r = 1.0 }) { return r; }(v) : (rest => rest)(v);
console.log(renamed({ radius: 2.0 }), renamed({ side: 1.0, name: "abc" }), renamed(null));
const afterContents = (v) => typeof v.x === "string" ? ((o) => o.x)(v) : Object.hasOwn(v, "x") ? (({ x }) => x + 1.0)(v) : (({ y }) => y)(v);
console.log(afterContents({ x: "x" }), afterContents({ x: 1.0 }), afterContents({ y: 5.0 }));
const dictionary = (v) => typeof v === "object" ? (({ a }) => a)(v) : (s => s)(v);
console.log(dictionary({ a: 1.0 }), dictionary({}), dictionary("s"));
export {};
