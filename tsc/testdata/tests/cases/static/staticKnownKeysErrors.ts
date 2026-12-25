// Where a comparison doesn't make a key of a dictionary known
type D = { [key: string]: string };
const needs = (r: { a: string }): string => r.a;
const x: D = { a: "x" };

const unchecked = (d: D): string => needs(d);
const wrongBranch = (d: D): string => d.a === undefined ? needs(d) : "";
const wrongKey = (d: D): string => d.b !== undefined ? needs(d) : "";
const dynamic = (d: D, k: "a" | "b"): string => d[k] !== undefined ? needs(d) : "";
const afterwards = (d: D): string => {
    if (d.a !== undefined) {
        console.log(needs(d));
    }
    return needs(d);
};
const either = (d: D): string => d.a !== undefined || d.b !== undefined ? needs(d) : "";
const wrongLiteral = (d: D): string => d.a !== "x" ? needs(d) : "";
const wrongType = (d: D): string => {
    const f = (r: { a: "x" }): "x" => r.a;
    return d.a !== undefined ? f(d) : "";
};
const nullIsNoAbsence = (d: { [key: string]: string | null }): string => d.a !== undefined ? needs(d) : "";
const optionalStays = (d: D): { a: string; b?: string } | null => d.a !== undefined ? d : null;

// The type of a record that isn't around the dictionary, and of a class, stays the same
const sibling = (v: { d: D; e: D }): string => v.d.a !== undefined ? needs(v.e) : "";
class Box {
    readonly d: D;
    constructor(d: D) {
        this.d = d;
    }
}
const field = (v: { b: Box }): { b: { d: { a: string } } } | null => v.b.d.a !== undefined ? v : null;
console.log(field({ b: new Box(x) }));
export {};
