// Expressions that claim a type without proof, or need features that ts-static doesn't have.

type X = { x: double };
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

// A regular expression has no type, so nothing is said about what is done with it.
const regExp: { a?: bigint } = /a/;
const same = /a/ === /b/;
const tested = /a/gi.test("a");
const matched = ((v: {} | string): string => match(v, (s: string) => "text", (o: {}) => "record"))(/a/);
const invalid = /(/;

// The parts of a tagged template are still checked.
const tag = (texts: string[], ...values: bigint[]): string => "";
const tagged: bigint = tag`a${1}b`;
const plain = tag`a`;
const nested = tag`a${tag`b`}${missing}${text as string}`;
const method = { m: tag }.m<string>`c`;
const optional = { m: tag }?.m`c`;
const untagged = `a${`b`}`;

const meta: string = import.meta.url;

// TypeScript infers that this proves `v` to be a string, but ts-static has no type predicates.
function isDefined(v: string | undefined) { return v !== undefined; }
const l = (v: string | undefined): string => isDefined(v) ? v : "none";

export {};
