// A `decimal` becomes a `double` or a `bigint` only through a function.

// @module: esnext

export {};

const show = (v: bigint | Error): string => match(v, ({ message }: Error) => "Error: " + message, (n: bigint) => `${n}`);
const large = (v: bigint | Error, expected: bigint): boolean => match(v, (_: Error) => false, (n: bigint) => n === expected);

// The nearest `double`
console.log(toDouble(3), toDouble(-1.5), toDouble(0), toDouble(0.1), toDouble(0.10000000000000000001), toDouble(1e21));
console.log(toDouble(9007199254740993), toDouble(1.7976931348623157e308), toDouble(5e-324));
console.log(toDouble(1e400), toDouble(-1e400), toDouble(1e999999999999999999999), toDouble(1e-400), toDouble(1e-999999999999999999999));

// Whole numbers
console.log(toBigint(0), toBigint(7), toBigint(-7), toBigint(100), toBigint(-1e3), toBigint(9007199254740993), toBigint(123456789012345678901234567890));

// Halves are rounded away from zero.
console.log(toBigint(0.4), toBigint(0.5), toBigint(1.5), toBigint(2.5), toBigint(2.49999999999999999999), toBigint(9.5), toBigint(99.99));
console.log(toBigint(-0.4), toBigint(-0.5), toBigint(-1.5), toBigint(-2.5), toBigint(-2.49999999999999999999));
console.log(toBigint(0.05), toBigint(0.09), toBigint(-0.09), toBigint(1e-999999999999999999999), toBigint(12.5e-1));

// The limit is a million digits.
console.log(large(toBigint(1e999999), 10 ** 999999), large(toBigint(-1e999999), -(10 ** 999999)));
console.log(show(toBigint(1e1000000)), show(toBigint(-1e999999999999999999999)));

// Numbers from JSON
const convert = (text: string) => match(JSON.parse(text), (d: decimal) => ({ double: toDouble(d), bigint: show(toBigint(d)) }), _ => "no number");
console.log(["8080", "0.25", "-2.5", "1e2", "1e400", "1e999999999", "-0", "true"].map(convert));

// They are ordinary values.
const prices: decimal[] = [1.25, 2.5, 3];
console.log(prices.map(toDouble), prices.map(toBigint).map(show));
const functions = { toDouble, convert: toBigint };
console.log(functions.toDouble(1.5), functions.convert(1.5));
{
    const toDouble = (s: string) => s;
    console.log(toDouble("another function"));
}
