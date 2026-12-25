//// [tests/cases/static/staticUnionReadsErrors.ts] ////

//// [staticUnionReadsErrors.ts]
// A read from a union includes `undefined` if some member has the property or element only by its index signature.
type Named = { name: string } | { [key: string]: string };
type Kind = { kind: "a"; name: string } | { [key: string]: string };
type Names = [string] | string[];

// Accesses
const a1 = (v: Named): string => v.name;
const a2 = (v: Named): string => v["name"];
const a3 = (v: Kind): string => v.kind === "a" ? v.name : "other";
const a4 = (v: Names): string => v[0];
const a5 = (v: [string, bigint] | [string, ...bigint[]]): bigint => v[1];
const a6 = (v: { first: string; second: string } | { [key: string]: string }, key: "first" | "second"): string => v[key];
const a7 = (v: { name: { first: string } } | { [key: string]: { first: string } }): string => v.name.first;
const a8 = (v: { call: () => bigint } | { [key: string]: () => bigint }): bigint => v.call();
const a9 = (v: { age: bigint; name: string } | { name: string } | { [key: string]: string }): string => v.name;
const a10 = (v: [string, string] | [...string[], string]): string => v[1];

// Patterns
const b1 = ({ name }: Named): string => name;
const b2 = ([name]: Names): string => name;
const b3 = ({ inner: { name } }: { inner: Named }): string => name;
const b4 = ({ kind, name }: Kind): string => kind === "a" ? name : "other";
const b5 = (v: Named): string => {
    const { ...rest } = v;
    return rest.name;
};

// Optional chains
const c1 = (v: Named | undefined): string | null => v === undefined ? null : v?.name;
const c2 = (v: { inner?: Names }): string => v.inner?.[0] === undefined ? v.inner?.[0] ?? "none" : v.inner?.[1];

// Type parameters
const d1 = <T extends Named>(v: T): string => v.name;
const d2 = <T extends Named>(v: T): T["name"] => v.name;
const d3 = <T extends Names>(v: T): string => v[0];
const d4 = <T extends Named>({ name }: T): string => name;
const d5 = <T, K extends keyof T>(v: T, key: K): T[K] => v[key];
const d6: string = d5<Named, "name">({}, "name");
const d7 = (v: Named["name"]): string => v;

// Spreads
const e1 = (v: Named): string => ({ ...v }).name;


//// [staticUnionReadsErrors.js]
// Accesses
const a1 = (v) => v.name;
const a2 = (v) => v["name"];
const a3 = (v) => v.kind === "a" ? v.name : "other";
const a4 = (v) => v[0];
const a5 = (v) => v[1];
const a6 = (v, key) => v[key];
const a7 = (v) => v.name.first;
const a8 = (v) => v.call();
const a9 = (v) => v.name;
const a10 = (v) => v[1];
// Patterns
const b1 = ({ name }) => name;
const b2 = ([name]) => name;
const b3 = ({ inner: { name } }) => name;
const b4 = ({ kind, name }) => kind === "a" ? name : "other";
const b5 = (v) => {
    const { ...rest } = v;
    return rest.name;
};
// Optional chains
const c1 = (v) => v === undefined ? null : v?.name;
const c2 = (v) => v.inner?.[0] === undefined ? v.inner?.[0] ?? "none" : v.inner?.[1];
// Type parameters
const d1 = (v) => v.name;
const d2 = (v) => v.name;
const d3 = (v) => v[0];
const d4 = ({ name }) => name;
const d5 = (v, key) => __get_1(v, key);
const d6 = d5({}, "name");
const d7 = (v) => v;
// Spreads
const e1 = (v) => ({ ...v }).name;
function __get_1(v, name) {
    const p = v?.[name];
    return p === void 0 || Object.hasOwn(v, name) || Object.getPrototypeOf(v) !== Object.prototype ? p : void 0;
}
export {};
