// A literal converts to `decimal` with every digit, also one that a `double` would round.

const show = (d: decimal) => d;
console.log(show(3), show(-3), show(0x10), show(1_000), show(9007199254740993), show(-9007199254740993), show(123456789012345678901234567890));
console.log(show(1.5), show(-1.5), show(.5), show(5.), show(1.50), show(1_0.2_5), show(0.1), show(0.10000000000000000001), show(-0.10000000000000000001));
console.log(show(1e999), show(-1e999), show(1e-999), show(1E+2), show(10e-1), show(1e999999999), show(0.0), show(-0.0), show(0e5));

// The type of a variable remembers the digits, but its value is a `double`.
const whole = 3, precise = 0.10000000000000000001, huge = 1e999, power = 1152921504606846976.0;
console.log(whole, precise, huge, power);
console.log(show(whole), show(precise), show(huge), show(power), show((precise)), show(precise satisfies double));
const asDouble: double = precise;
const sum: double = 1.5 + 2.5;
const widened: { x: double } = { x: 1.5 };
const inferred = { x: 1.5 };
const stillDouble: { x: double } = inferred;
console.log(asDouble, sum, widened, stillDouble, precise * 2);

// Inside of values.
type Item = { price: decimal; tags?: (decimal | string)[] };
const item: Item = { price: 9.99, tags: [1, "a", 2.50] };
const items: Item[] = [item, { price: 5 }];
const pair: [decimal, double] = [1, 1];
const table: { [key: string]: decimal } = { a: 1, b: 2.5 };
console.log(item, items, pair, table);
const literals = { price: 7, tags: [0.10000000000000000001, 8, "b"] } as const;
const converted: Item = literals;
console.log(converted);
const array = [1, 2, 3] as const;
const decimals: decimal[] = array;
console.log(decimals);

// Default values, results and conditions.
const withDefault = (d: decimal = 1.5, { x = 2 }: { x?: decimal } = {}) => [d, x];
console.log(withDefault(), withDefault(3, { x: 4 }));
const choose = (b: boolean): decimal => b ? 1 : 2.5;
const chosen = (b: boolean) => b ? 0.10000000000000000001 : 2;
const orOther = (d: decimal | undefined): decimal => d ?? 7;
const literalOrOther = (d: 1.5 | undefined): decimal => d ?? 7;
console.log(choose(true), choose(false), orOther(undefined), orOther(8), literalOrOther(undefined), literalOrOther(1.5));
const maybe = (b: boolean): 3 | 0.5 => b ? 3 : 0.5;
console.log(show(maybe(true)), show(maybe(false)));
const three = (): 3 => { console.log("called"); return 3; };
const exact = (): 0.10000000000000000001 => { console.log("called"); return 0.10000000000000000001; };
console.log(show(three()), show(exact()));
const lazy: () => decimal = three;
console.log(lazy());

// In a union, a literal becomes the first member that it converts to.
const doubleFirst: (double | decimal)[] = [3, 1.5, 9007199254740993];
const decimalFirst: (decimal | double)[] = [3, 1.5, 9007199254740993];
const beforeBigint: (decimal | bigint)[] = [3, 9007199254740993];
const afterBigint: (bigint | decimal)[] = [3, 1.5];
const literalFirst: (3 | decimal)[] = [3, 4];
console.log(doubleFirst, decimalFirst, beforeBigint, afterBigint, literalFirst);
const keep = (v: double | bigint | string): decimal | double | bigint | string => v;
console.log(keep(3.0), keep(3), keep("a"));

// It is a kind of its own.
type Any = null | boolean | bigint | double | string | string[] | Error | decimal | { digits: string };
const kind = (v: Any) => match(v,
    (_: null) => "null", (_: string[]) => "array", (_: Error) => "error", (_: decimal) => "decimal", (_: { digits: string }) => "record",
    (_: double) => "double", (_: bigint) => "bigint", _ => "other");
console.log(kind(null), kind(["a"]), kind(new Error("e")), kind(show(1)), kind({ digits: "1" }), kind(1.5), kind(1), kind("s"));
const isDecimal = <T,>(v: T) => match(v, (_: decimal) => true, _ => false);
console.log(isDecimal(show(1)), isDecimal(1), isDecimal(1.5), isDecimal(new Error("a")), isDecimal({ digits: "1", exponent: 0 }));
const isRecord = <T,>(v: T) => match(v, (_: { digits: string }) => true, _ => false);
console.log(isRecord(show(1)), isRecord({ digits: "1" }));

// Type parameters.
const same = <T extends decimal>(v: T): T => v;
const first = <T,>(v: T, others: T[]): T => v;
console.log(same(3), same(1.5), first<decimal>(3, [1.5]));

// Literal types with the same `double` have the same values.
type Rounded = { k: 0.1; a: string } | { k: 0.10000000000000000001; b: string } | { k: 0.2; c: string };
const near = (v: 0.10000000000000000001 | 0.2, w: 0.1 | 0.2) => v === w ? v : "different";
console.log(near(0.10000000000000000001, 0.1), near(0.2, 0.1));
const sameValue: 0.1 = 0.10000000000000000001;
console.log(match(precise, (_: 0.1) => "fits"), show(sameValue));

// Reached through a type parameter, and as text.
const priceOf = <T extends { price: decimal; error?: Error }>(v: T): decimal | Error => v.error ?? v.price;
console.log(priceOf(item), priceOf<Item & { error: Error }>({ price: 1.5, error: new Error("a") }));
console.log(`${show(0.10000000000000000001)} and ` + show(1e21));

// Literals that round to the same `double` keep their digits where they are written. Afterwards, their values are the same.
const large: decimal[] = [1152921504606846976.0, 1152921504606846976, 0.5];
const written = (b: boolean): decimal => b ? 0.1 : 0.10000000000000000001;
const later = (b: boolean): decimal => { const either = b ? 0.1 : 0.10000000000000000001; return either; };
const mixed: (decimal | { x: decimal })[] = [{ x: 1 }, 2, { x: 0.10000000000000000001 }];
console.log(large, written(true), written(false), later(false), mixed);

// The length of a tuple is a literal, but a plain number in JavaScript.
const lengthOf: decimal = pair.length;
// The private fields of a `decimal` don't count for a pattern.
const byName = (v: decimal | { digits: string }) => match(v, ({ digits }) => digits, rest => rest);
console.log(lengthOf, byName({ digits: "a" }), byName(show(1.5)));
