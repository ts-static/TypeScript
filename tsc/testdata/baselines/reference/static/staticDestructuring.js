//// [tests/cases/static/staticDestructuring.ts] ////

//// [staticDestructuring.ts]
// Variables from one destructuring narrow each other, because a value belongs to exactly one member of a union.

type Shape = { kind: "circle"; radius: double } | { kind: "square"; side: string };
const area = (v: Shape): double | string => {
    const { kind } = v;
    return kind === "circle" ? v.radius : v.side;
};
type Result = { ok: true; value: string } | { ok: false; value: double };
const show = ({ ok, value }: Result): string => ok ? value : "failed";
const local = (v: Result): string => {
    const { ok, value } = v;
    if (!ok) return "failed";
    return value;
};
console.log(area({ kind: "circle", radius: 1.5 }), show({ ok: true, value: "a" }), local({ ok: false, value: 2.5 }));

// Tuples.
type Pair = ["text", string] | ["size", double];
const pair = ([kind, value]: Pair): string => kind === "text" ? value : "size";
console.log(pair(["text", "b"]), pair(["size", 1.5]));

// No single property tells all members apart.
type Event = { type: "key"; data: string } | { type: "move"; data: double; x?: "l" } | { type: "move"; data: boolean; y?: "u" };
const event = ({ type, data }: Event): string => type === "key" ? data : "move";
const move = ({ type, data }: Event): double | boolean => type === "move" ? data : false;
console.log(event({ type: "key", data: "c" }), move({ type: "move", data: 2.5 }));

// A property that only one member requires.
type Both = { x: "a"; y?: "s" } | { y: "b"; x?: "t" };
const both = ({ x, y }: Both): "t" | "none" | undefined => y === "b" ? x : "none";
console.log(both({ y: "b" }), both({ y: "b", x: "t" }), both({ x: "a" }));

// A test on one variable also narrows the value that it was read from.
const source = (v: Result): string => {
    const { ok } = v;
    return ok ? v.value : "failed";
};
console.log(source({ ok: true, value: "d" }));

export {};


//// [staticDestructuring.js]
// Variables from one destructuring narrow each other, because a value belongs to exactly one member of a union.
const area = (v) => {
    const { kind } = v;
    return kind === "circle" ? v.radius : v.side;
};
const show = ({ ok, value }) => ok ? value : "failed";
const local = (v) => {
    const { ok, value } = v;
    if (!ok)
        return "failed";
    return value;
};
console.log(area({ kind: "circle", radius: 1.5 }), show({ ok: true, value: "a" }), local({ ok: false, value: 2.5 }));
const pair = ([kind, value]) => kind === "text" ? value : "size";
console.log(pair(["text", "b"]), pair(["size", 1.5]));
const event = ({ type, data }) => type === "key" ? data : "move";
const move = ({ type, data }) => type === "move" ? data : false;
console.log(event({ type: "key", data: "c" }), move({ type: "move", data: 2.5 }));
const both = ({ x, y }) => y === "b" ? x : "none";
console.log(both({ y: "b" }), both({ y: "b", x: "t" }), both({ x: "a" }));
// A test on one variable also narrows the value that it was read from.
const source = (v) => {
    const { ok } = v;
    return ok ? v.value : "failed";
};
console.log(source({ ok: true, value: "d" }));
export {};
