// @static: true

type Number = double | bigint;

// A whole number is compared with a `double` as a `double`, and with a `bigint` as a `bigint`.
const isThree = (v: Number): boolean => v === 3;
const isNotThree = (v: Number | undefined): boolean => 3 !== v;
const isLarge = (v: Number): boolean => v === 9007199254740993;
const isDoubleThree = (v: Number): boolean => v === 3.0;
console.log([isThree(3), isThree(3.0), isThree(4), isThree(3.5)], [isNotThree(3), isNotThree(3.0), isNotThree(undefined)], [isDoubleThree(3.0), isDoubleThree((3 satisfies bigint))]);
const three: bigint = 3;
const large: bigint = 9007199254740993;
console.log(isThree(three), isDoubleThree(three), isLarge(large), isLarge(9007199254740992.0));

// JavaScript's `==` would be wrong for texts and booleans.
const isOne = (v: Number | string | boolean): boolean => v === 1;
const isMinusOne = (v: Number | string): boolean => v !== -1;
const one: bigint = 1;
console.log(isOne(one), isOne(1.0), isOne("1"), isOne(true), isMinusOne(-1.0), isMinusOne("-1"));
const read = (v: Number | string): Number | string => {
    console.log("read");
    return v;
};
console.log(read(1.0) === 1, read("1") === 1);

// Variables whose type is a literal.
const isSmall = (v: Number, w: 1 | 2): boolean => v === w;
const isSmallOrText = (v: Number | string, w: 1 | 2 | "1"): boolean => w === v;
console.log(isSmall(one, 1), isSmall(2.0, 2), isSmall(2.0, 1), isSmallOrText(1.0, 1), isSmallOrText("1", 1), isSmallOrText("1", "1"));

// Other values are different if one is a `bigint` and the other a `double`.
const same = (v: Number, w: Number): boolean => v === w;
console.log(same(one, 1.0), same(one, one), same(1.0, 1.0));

// `decimal`
const isPrice = (v: decimal): boolean => v === 1.50;
const isWhole = (v: decimal | undefined): boolean => 3 === v;
const isAny = (v: decimal | double | string): boolean[] => [v === 1.5, v === 3, v === "3"];
const isExact = (v: decimal | double): boolean => v === 0.10000000000000000001;
const isJson = (v: Json): boolean[] => [v === 3, v === 1.5, v === "3", v === null];
const sameDecimal = (v: decimal, w: decimal): boolean => v === w;
const price: decimal = 1.5;
const exact: decimal = 0.10000000000000000001;
const tenth: decimal = 0.1;
console.log(isPrice(price), isPrice(3), isWhole(3), isWhole(undefined), isAny(price), isAny(1.5), isAny(3.0), isAny("3"), sameDecimal(1.0, 1), sameDecimal(1, 2));
console.log(isExact(exact), isExact(tenth), isExact(0.1), match(JSON.parse("3"), (e: Error) => [], rest => isJson(rest)), isJson(1.5), isJson("3"));

// Properties and elements.
type Item = { count: Number; name: string };
const isItem = (v: Item, w: { count: 3; name: string }): boolean => v === w;
const isLiteral = (v: Item): boolean => v === { count: 3, name: "a" };
const areOnes = (v: Number[], w: 1[]): boolean => v === w;
const isPair = (v: [Number, decimal | string]): boolean => v !== [1, 2];
console.log(isItem({ count: 3.0, name: "a" }, { count: 3, name: "a" }), isItem({ count: three, name: "a" }, { count: 3, name: "b" }), isLiteral({ count: 3.0, name: "a" }), isLiteral({ count: three, name: "a" }));
console.log(areOnes([1.0, one], [1, 1]), areOnes([1.0], [1, 1]), isPair([1.0, 2]), isPair([one, "2"]));

// Narrowing.
const narrow = (v: 3.0 | bigint | string): 3 | 3.0 | undefined => v === 3 ? v : undefined;
const others = (v: 3 | 3.0 | 4 | "a"): 4 | "a" | undefined => v === 3 ? undefined : v;
const all = (v: Number | decimal): 3 | 3.0 | decimal | undefined => v === 3 ? v : undefined;
console.log(narrow(3.0), narrow(three), narrow("3"), others(3.0), others(3), others(4), others("a"), all(3.0));
type Tagged = { k: 3.0; a: string } | { k: 3; b: string } | { k: 4; c: string };
const tagged = (v: Tagged): string => v.k !== 3 ? v.c : match(v, ({ a }: { a: string }) => a, ({ b }) => b);
const open = (v: { k: 3.0; a: string } | { k: bigint; b: string }): string => v.k === 3 ? match(v, ({ a }) => a, ({ b }) => b) : "other";
console.log(tagged({ k: 3.0, a: "a" }), tagged({ k: 3, b: "b" }), tagged({ k: 4, c: "c" }), open({ k: 3.0, a: "a" }), open({ k: three, b: "b" }), open({ k: one, b: "b" }));

// All members of a union share one comparison, which must not compare a `double` as if it were a literal.
const nan: double = 0.0 / 0.0;
const isMember = (v: { k: "a"; x: 1 } | { k: "b"; x: string }, w: { k: "a"; x: double } | { k: "b"; x: string }): boolean => v === w;
const isEntry = (v: { [key: string]: 1 | null }, w: { [key: string]: 1.0 | null }): boolean => v === w;
const isSameList = (v: [2] | [string[]], w: [double] | [string[]]): boolean => v === w;
const isSmallList = (v: [double], w: [1 | double]): boolean => v === w;
const isCounted = (v: { [key: string]: 2.0 | null }, w: { [key: string]: decimal | null }): boolean => v === w;
console.log(isMember({ k: "a", x: 1 }, { k: "a", x: 1.0 }), isMember({ k: "b", x: "1" }, { k: "a", x: 1.0 }), isEntry({ a: 1 }, { a: 1.0 }), isEntry({ a: null }, {}));
console.log(isSameList([2], [2.0]), isSameList([["2"]], [["2"]]), isSameList([["2"]], [2.0]), isSmallList([nan], [nan]), isSmallList([1.0], [1]), isCounted({ a: 2.0 }, { a: 2 }), isCounted({ a: 2.0 }, { a: 3 }));
