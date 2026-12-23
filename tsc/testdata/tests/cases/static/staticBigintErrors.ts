// @static: true

const large: double = 9007199254740993;
const whole: bigint = 3;
const a: double = whole;
const b: double[] = [1, whole];
const c: bigint = 1.0;
const d: 3 = 3.0;
const e: { x: double } = { x: whole };
const huge: double = 9007199254740993 satisfies 9007199254740993;

// Operators need two operands of the same type, after literals were converted.
const f = 1.5 + whole;
const g = 1.5 * 9007199254740993;
const h = whole / 2;
const i = whole / whole;
const j = +3;
const k = (x: double): boolean => x === 9007199254740993;
const l = (x: double): boolean => x === whole;

// A `bigint` literal would become the earlier `double`.
type M = double | 3;
type N = 1.0 | 1;
type O = { x: double } | { x: 3 };
type P = 3 | double;
type Q = double | bigint;

// Type arguments aren't converted.
const half = <T extends double>(v: T): T => v;
const r = half<3>(3);
type Box<T extends { x: double }> = T;
type S = Box<{ x: 3 }>;
const getLength = <T extends { length: bigint }>(v: T): bigint => v.length;
const t = getLength(["a"]);
const u = getLength({ length: 3 });

// Names of properties are strings.
const v = { 1: "a", 1.5: "b", [2]: "c", "3": "d" };
type W = { 1: string };
const { "3": x } = v;
const { 0: y } = ["a"];
const w = { "3": "d" };
const z = w[3];
