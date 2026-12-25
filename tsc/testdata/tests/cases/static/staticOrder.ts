// @static: true

// `<`, `>`, `<=` and `>=` compare two `decimal` values exactly.
const order = (a: decimal, b: decimal): string => `${a} ${a < b ? "<" : a > b ? ">" : "="} ${b}, ${a <= b}, ${a >= b}`;

// Signs and zeros
console.log(order(1, 2), "|", order(-1, 1), "|", order(1, -1), "|", order(-1, -2), "|", order(-2, -1));
console.log(order(0, 1), "|", order(0, -1), "|", order(1, 0), "|", order(-1, 0), "|", order(0.0, -0.0), "|", order(0, 0e999));

// The same number written in different ways
console.log(order(1.50, 1.5), "|", order(100, 1e2), "|", order(-0.001, -1e-3), "|", order(120, 1.2e2));

// Digits and places
console.log(order(12, 123), "|", order(9, 10), "|", order(1.23, 1.3), "|", order(-1.23, -1.3), "|", order(0.09, 0.1), "|", order(99.9, 100), "|", order(1.2, 1.23));

// Different numbers with the same `double`
console.log(order(0.1, 0.10000000000000000001), "|", order(9007199254740993, 9007199254740992), "|", order(-0.1, -0.10000000000000000001));

// Huge and tiny exponents, whose digits are never written out
console.log(order(1e999999999, 1), "|", order(1e999999999, 2e999999999), "|", order(1e999999999, 9.9e999999998));
console.log(order(1e-999999999, 0), "|", order(1e-999999999, 1e-999999998), "|", order(-1e999999999, -1e-999999999), "|", order(1e99999999999999999999, 1e99999999999999999998));

// A literal converts to the other type.
const isPositive = (d: decimal): boolean => d > 0;
const isSmall = (d: decimal): boolean => 0.1 >= d;
const limit = 0.10000000000000000001;
const isBelowLimit = (d: decimal): boolean => d < limit;
const maximum = (b: boolean): 3 | 2.5 => b ? 3 : 2.5;
console.log(isPositive(0.5), isPositive(-1), isPositive(0), isSmall(0.1), isSmall(0.10000000000000000001), isBelowLimit(0.1), isBelowLimit(limit));
console.log(maximum(true) > isOne(2.75), maximum(false) > isOne(2.75), (2) < (isOne(3)));
function isOne(d: decimal): decimal { return d; }

// JSON has decimals.
const tax = JSON.parse(`{ "rate": 0.19 }`);
console.log(match(tax, ({ rate }: { rate: decimal }) => rate > 0.1 && rate < 0.2, _ => false));

// Operands are evaluated once, from the left. The program can use the names.
const read = (d: decimal): decimal => { console.log("read", d); return d; };
console.log(read(1) < read(2), !(read(3) <= read(2)));
const compare = (a: decimal, b: decimal): boolean => a < b;
console.log(compare(1, 2), [3, 1, 2].filter(n => n > 1).length);

// The type of a known key converts to that of the other entries.
type Prices = { base: 1; [key: string]: decimal };
const isExpensive = (prices: Prices, key: string): boolean => {
    const price = prices[key];
    return price !== undefined && price > 1;
};
const isBasePrice = (prices: Prices, key: "base" | "other"): boolean => (prices[key] ?? 0) >= 1;
console.log(isExpensive({ base: 1, other: 2 }, "base"), isExpensive({ base: 1, other: 2 }, "other"), isBasePrice({ base: 1 }, "base"), isBasePrice({ base: 1 }, "other"));

// The constraint decides for a type parameter.
const largest = <T extends decimal>(a: T, b: T): T => a > b ? a : b;
const isMore = <T extends decimal>(a: T): boolean => a > 1.5;
const threeIsMore = <T extends 3>(a: T, b: decimal): boolean => a > b;
const orLiteral = <T extends decimal>(a: T | 1, b: decimal): boolean => a < b;
const inRecord = <T extends { price: decimal }>(a: T, b: T): boolean => a.price < b.price;
console.log(largest<decimal>(1, 2), isMore<decimal>(2), threeIsMore(3, 2.5), orLiteral<decimal>(1, 1.5), orLiteral<decimal>(2, 1.5), inRecord<{ price: decimal }>({ price: 1 }, { price: 2 }));
const firstBelow = <T extends decimal, U extends decimal>(a: T, b: U): boolean => a < b;
console.log(firstBelow<decimal, decimal>(1, 2));

// A function with versions
const isEqualAndSmall = <T extends Data>(a: T | 1, b: T, d: decimal): boolean => a === b && d < 2;
const sizeOf = <T>(v: T): string => match(v, (d: decimal) => d < 1 ? "small" : "large", (s: string) => s < "m" ? "early" : "late", _ => "other");
console.log(isEqualAndSmall<double>(1, 1.0, 1.5), isEqualAndSmall<bigint>(1, 1, 2.5), sizeOf<decimal>(0.5), sizeOf<decimal>(1), sizeOf("a"), sizeOf(0.5));

// A union of `decimal` and a literal
const literalOrDecimal = (a: 3 | decimal, b: 3 | decimal): boolean => a < b;
console.log(literalOrDecimal(3, 3.5), literalOrDecimal(3, 3), literalOrDecimal(2, 3));

// Two other numbers are compared as before, a `bigint` and a `double` also with each other.
const mixed = (a: double, b: bigint): boolean => a < b;
const either = (a: double | bigint, b: double | bigint): boolean => a >= b;
console.log(mixed(1.5, 2), mixed(9007199254740992.0, 9007199254740993), either(2, 1.5), 1 < 2.5, 0.0 / 0.0 < 1.0);
const numbers = <T extends double, U extends bigint>(a: T, b: U): boolean => a < b;
console.log(numbers<double, bigint>(1.5, 2));

// Texts are compared by their character codes.
const texts = (a: string, b: "b" | `${bigint}px`): boolean => a < b;
const genericTexts = <T extends string>(a: T, b: T): boolean => a <= b;
console.log(texts("a", "b"), texts("Z", "b"), texts("ä", "b"), genericTexts<string>("a", "a"));
