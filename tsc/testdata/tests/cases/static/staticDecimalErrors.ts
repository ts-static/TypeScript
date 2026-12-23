// A `decimal` is a nominal type. Only literals convert to it, and it converts to nothing else.

const d: decimal = 3;
const n = (v: bigint): decimal => v;
const x = (v: double): decimal => v;
const s: decimal = "3";
const widened = { x: 3, y: 1.5 };
const fromWidened: { x: decimal } = widened;
const fromWidenedDouble: { y: decimal } = widened;
const infinity: decimal = 1.0 / 0.0;

const toDouble: double = d;
const toBigint: bigint = d;
const toLiteral: 3 = d;
const toString: string = d;
const toRecord: { digits: string } = d;
const toEmpty: {} = d;
const toOptional: { x?: double } = d;
const toDictionary: { [key: string]: string } = d;
const toError: Error = d;
const fromRecord: decimal = { digits: "3", exponent: 0 };
const fromEmpty: decimal = {};
const fromError: decimal = new Error("a");
const spread = { ...d };
const { ...rest } = d;

// No arithmetic yet.
d + d;
d * 2;
d + 1.5;
-d;
+d;
~d;
d < d;
d < 3;
const generic = <T extends decimal>(v: T) => -v;

// Not compared yet.
d === d;
d === 3;
d !== 1.5;
const compareUnion = (a: decimal | string) => a === "a";
const compareUnionWithLiteral = (a: decimal | string) => a === 3;
const compareUnknown = <T,>(v: T) => v === 1.5;

// The class.
new decimal();
decimal("3");
decimal.parse;
d.digits;
class Special extends decimal {}

// A later member that would become an earlier one.
type U1 = decimal | 3;
type U2 = decimal | 1.5;
type U3 = 3 | 1.5 | decimal | double | bigint;
type U4 = { x: decimal } | { x: 3 };
type U5 = { x: 3 } | { x: decimal };

// The value of a literal is a `bigint` or a `double`, and the value of a `decimal` is neither.
match(3, (_: decimal) => 1, rest => 2);
match(1.5, (_: decimal) => 1, rest => 2);
match(d, (_: 3) => 1, rest => 2);
match(d, (_: double) => 1, rest => 2);
match(d, (_: bigint) => 1, rest => 2);
const inRecord = (v: { x: 3 }) => match(v, (_: { x: decimal }) => 1, rest => 2);

// A type argument is used as it is.
const same = <T extends decimal>(v: T): T => v;
same<3>(3);
same<1.5>(1.5);
const inside = <T extends { x: decimal }>(v: T): decimal => v.x;
inside<{ x: 3 }>({ x: 3 });

// A program can use the name.
const shadow = () => { type decimal = string; const v: decimal = "a"; return v; };

// Private fields can't be read by a pattern either.
const { digits } = d;
const byPattern = ({ digits }: decimal) => digits;
match(d, ({ digits }: decimal) => digits);
match(d, ({ digits }) => digits);
