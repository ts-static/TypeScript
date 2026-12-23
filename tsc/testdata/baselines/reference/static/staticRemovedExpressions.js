//// [tests/cases/static/staticRemovedExpressions.ts] ////

//// [staticRemovedExpressions.ts]
// Expressions that claim a type without proof, or need features that ts-static doesn't have.

interface X { x: double; }
const text: string | double = "s";

const a = text as string;
const b = <string>text;
const c = [1][0]!;
const c2 = <const>[1];
const d = text == 1.0;
const e = text != 1.0;
const f = "x" in { x: 1 };
const g = {} instanceof isDefined;

function rest() {
    const inner = () => arguments;
    return { y: 5, ...arguments };
}
function target() { return new.target; }

const h = async () => 1;
async function i() { await h(); }
const j = { async f() {}, *g() {} };
function* k() { yield 1; }
await h();

// TypeScript infers that this proves `v` to be a string, but ts-static has no type predicates.
function isDefined(v: string | undefined) { return v !== undefined; }
const l = (v: string | undefined): string => isDefined(v) ? v : "none";

export {};


//// [staticRemovedExpressions.js]
// Expressions that claim a type without proof, or need features that ts-static doesn't have.
const text = "s";
const a = text;
const b = text;
const c = [1n][0];
const c2 = [1n];
const d = text == 1.0;
const e = text != 1.0;
const f = "x" in { x: 1n };
const g = {} instanceof isDefined;
function rest() {
    const inner = () => arguments;
    return { y: 5n, ...arguments };
}
function target() { return new.target; }
const h = async () => 1n;
async function i() { await h(); }
const j = { async f() { }, *g() { } };
function* k() { yield 1n; }
await h();
// TypeScript infers that this proves `v` to be a string, but ts-static has no type predicates.
function isDefined(v) { return v !== undefined; }
const l = (v) => isDefined(v) ? v : "none";
export {};
