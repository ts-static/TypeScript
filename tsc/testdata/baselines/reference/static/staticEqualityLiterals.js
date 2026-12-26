//// [tests/cases/static/staticEqualityLiterals.ts] ////

//// [places.ts]
// Literals in a type argument count as literals in `===`, as in the same function written for the type argument.
export const count = <T extends Data>(items: T[], item: { row: double }): bigint => items.filter(i => i === item).length;
export const isSame = <T extends Data>(a: T, b: T): boolean => a === b;

//// [main.ts]
import { count, isSame } from "./places.js";

type Cell = { row: 0 | 1 };
const cells: Cell[] = [{ row: 0 }, { row: 1 }];
const place: { row: double } = { row: 1.0 };
const countCells = (items: Cell[], item: { row: double }): bigint => items.filter(i => i === item).length;
console.log("cells", countCells(cells, place), count(cells, place), count<Cell>(cells, place));
// All of these share a version, in which nothing widens.
console.log("no literals", count([{ row: 1.0 }], place), count<{ row: bigint }>([{ row: 1 }], place), count(["a"], place), count([[1.0]], place), count<{ row: double; name: 1 }>([{ row: 1.0, name: 1 }], place));

const isPlace = <T extends Data>(item: T, place: { x: double }): boolean => item === place;
const one: { x: 1 } = { x: 1 };
console.log("record", one === { x: 1.0 }, isPlace<{ x: 1 }>(one, { x: 1.0 }), isPlace(one, { x: 1.0 }), isPlace(one, { x: 2.0 }));
const isNumber = <T extends Data>(item: T, n: double): boolean => item === n;
console.log("number", isNumber<1>(1, 1.0), isNumber<1 | "a">(1, 1.0), isNumber<1 | "a">("a", 1.0), isNumber<bigint>(1, 1.0), isNumber(1.0, 1.0), isNumber(0.0 / 0.0, 0.0 / 0.0));
// Every `bigint` in `1 | 1.0` comes from a literal, but none in `bigint | 1.0`.
console.log("several", isNumber<1 | 1.0>(1, 1.0), isNumber<bigint | 1.0>(1, 1.0), isNumber<bigint | 1.0>(1.0, 1.0));
const isDecimal = <T extends Data>(d: decimal, item: T): boolean => d !== item;
console.log("decimal", isDecimal<1>(1, 1), isDecimal<1.5>(1.5, 1.5), isDecimal<double>(1.5, 1.5), isDecimal<decimal>(1.5, 1.5), isDecimal<0.1234567890123456789>(0.1234567890123456789, 0.1234567890123456789));
const isEither = <T extends Data>(item: T, other: double | bigint): boolean => item === other;
console.log("both types", isEither<1>(1, 1.0), isEither<1>(1, 1), isEither<bigint>(1, 1.0), isEither<double | bigint>(1, 1.0));

// Two type parameters
const areEqual = <T extends Data, U extends Data>(a: T, b: U): boolean => a === b;
console.log("two parameters", areEqual<1, double>(1, 1.0), areEqual<{ x: double }, { x: 1 }>({ x: 1.0 }, { x: 1 }), areEqual<bigint, double>(1, 1.0), areEqual<1, 1.0>(1, 1.0), areEqual("a", "a"));

// Inside of other types
const inList = <T extends Data>(a: T[], b: double[]): boolean => a === b;
console.log("list", inList<1 | 2>([1, 2], [1.0, 2.0]), inList<1 | 2>([1, 2], [1.0]), inList<bigint>([1], [1.0]));
const inTuple = <T extends Data>(a: [string, T], b: [string, double]): boolean => a === b;
console.log("tuple", inTuple<1>(["a", 1], ["a", 1.0]), inTuple<bigint>(["a", 1], ["a", 1.0]));
const inRest = <T extends (bigint | string)[]>(a: [...T, 2], b: [1.0, 2]): boolean => a === b;
console.log("rest element", inRest<[1]>([1, 2], [1.0, 2]), inRest<[bigint]>([1, 2], [1.0, 2]));
const inDictionary = <T extends Data>(a: { [key: string]: T }, b: { home: double }): boolean => a === b;
console.log("dictionary", inDictionary<1>({ home: 1 }, { home: 1.0 }), inDictionary<bigint>({ home: 1 }, { home: 1.0 }), inDictionary<1>({}, { home: 1.0 }));
const isEntry = <T extends Data>(a: T, b: { [key: string]: double }): boolean => a === b;
console.log("entries", isEntry<{ a: 1 }>({ a: 1 }, { a: 1.0 }), isEntry<{ [key: string]: 1 }>({ b: 1 }, { b: 1.0 }));
const isNote = <T extends Data>(a: { value?: T }, b: { value?: double }): boolean => a === b;
console.log("optional", isNote<1>({ value: 1 }, { value: 1.0 }), isNote<1>({}, {}), isNote<bigint>({ value: 1 }, { value: 1.0 }));
type Shape = { kind: "a"; x: 1 } | { kind: "b"; x: bigint };
const isShape = <T extends Data>(a: T, b: { kind: "a" | "b"; x: double }): boolean => a === b;
console.log("union", isShape<Shape>({ kind: "a", x: 1 }, { kind: "a", x: 1.0 }), isShape<Shape>({ kind: "b", x: 1 }, { kind: "b", x: 1.0 }));
type Tree<T> = { value: T; children: Tree<T>[] };
const isTree = <T extends Data>(a: Tree<T>, b: Tree<double>): boolean => a === b;
console.log("recursive", isTree<1>({ value: 1, children: [{ value: 1, children: [] }] }, { value: 1.0, children: [{ value: 1.0, children: [] }] }), isTree<bigint>({ value: 1, children: [] }, { value: 1.0, children: [] }));
type Growing<T> = { value: T; next?: Growing<T[]> };
const isFirst = <T extends Data>(item: T, first: Growing<double>): boolean => item === first;
console.log("growing", isFirst<{ value: 1 }>({ value: 1 }, { value: 1.0 }), isFirst<{ value: bigint }>({ value: 1 }, { value: 1.0 }));
class Email {
    constructor(private id: 1) {}
}
const isEmail = <T extends Data>(a: T, b: { email: Email; n: double }): boolean => a === b;
console.log("class", isEmail<{ email: Email; n: 1 }>({ email: new Email(1), n: 1 }, { email: new Email(1), n: 1.0 }));
const isMapped = <T extends Data>(a: { [K in keyof T]: T[K][] }, b: { x: double[] }): boolean => a === b;
console.log("mapped type", isMapped<{ x: 1 }>({ x: [1] }, { x: [1.0] }), isMapped<{ x: bigint }>({ x: [1] }, { x: [1.0] }));
const isPart = <T extends { id: bigint }>(id: T["id"], b: double): boolean => id === b;
console.log("part of a type parameter", isPart<{ id: 1 }>(1, 1.0), isPart<{ id: bigint }>(1, 1.0));

// A spread with another type of number
type Price = { currency: string; amount: decimal };
const isAmount = <T extends Data & Price>(price: T, amount: 1 | double): boolean => price === { ...price, amount };
console.log("spread", isAmount<Price>({ currency: "EUR", amount: 1 }, 1), isAmount<Price>({ currency: "EUR", amount: 1 }, 1.0), isAmount<Price>({ currency: "EUR", amount: 2 }, 1));
const isWidth = <T extends Data & { width: double }>(box: T, width: 1): boolean => box === { ...box, width };
console.log("spread of a double", isWidth({ width: 1.0, name: 1 }, 1), isWidth({ width: 2.0 }, 1));
type Measure = { unit: "m"; size: decimal } | { unit: "px"; size: bigint };
const isSize = <T extends Data & Measure>(measure: T, size: 1): boolean => measure === { ...measure, size };
console.log("spread of several members", isSize<Measure>({ unit: "m", size: 1 }, 1), isSize<Measure>({ unit: "px", size: 1 }, 1), isSize<Measure>({ unit: "px", size: 2 }, 1));

// Through other functions
const isAny = <T extends Data>(items: T[], n: double): boolean => items.filter(item => isNumber(item, n)).length > 0;
console.log("through another function", isAny<1 | 2>([1, 2], 2.0), isAny<bigint>([1, 2], 2.0));
const isListed = <T extends Data>(item: T, n: double): boolean => inList([item], [n]);
console.log("part of a type argument", isListed<1>(1, 1.0), isListed<bigint>(1, 1.0));
const isInner = <T extends Data>(item: T): boolean => {
    const isEqualTo = (n: double): boolean => item === n;
    return isEqualTo(1.0);
};
console.log("inner function", isInner<1>(1), isInner<bigint>(1), isInner(1.0));
const isOneIn = (cell: Cell): boolean => count([cell], { row: 1.0 }) === 1;
console.log("without type parameters", isOneIn({ row: 1 }), isOneIn({ row: 0 }));

// The constraint only allows literals, so one version is enough.
const isDigit = <T extends 1 | 2>(digit: T, n: double): boolean => digit === n;
const isUnit = <T extends Data & { x: 1 }>(p: T, q: { x: double }): boolean => p === q;
// Some values of the constraint are never equal, but its literals are.
const isWhole = <T extends bigint>(whole: T, n: double): boolean => whole === n;
console.log("constraints", isDigit(1, 1.0), isDigit(2, 1.0), isUnit({ x: 1 }, { x: 1.0 }), isWhole<1>(1, 1.0), isWhole<bigint>(1, 1.0));

// The `double` is written as a literal.
const isThree = <T extends Data>(item: T): boolean => item === 3.0;
console.log("literal in the function", isThree<3>(3), isThree<bigint>(3), isThree(3.0));

// These don't depend on literals in the type argument, so they can be stored.
const isText = <T extends Data>(item: T, other: string | { name: string }[]): boolean => item === other;
const isChanged = <T extends Data>(item: T, old: T | undefined): boolean => old !== undefined && item !== old;
const isKept = <T extends Data>(a: { item: T; note?: string } | null, b: { item: T; note?: string }): boolean => a === b;
const isBig = <T extends Data>(item: T, n: bigint): boolean => item === n;
const isWritten = <T extends Data>(item: T): boolean => item === 3 || item === 1.5 || item === { x: 2 };
const isKey = <T extends string>(item: T, n: string | double): boolean => item === n;
const isPoint = <T extends Data & { x: double }>(item: T, point: { x: double }): boolean => item === point;
type One = { x: 1 };
const isShared = <T extends Data>(a: { p: One | T } | null, b: { p: One | T }): boolean => a === b;
const stored = { isShared, isSame, isText, isChanged, isKept, isBig, isWritten, isKey, isPoint, isDigit, isUnit };
console.log("stored", stored.isSame<{ x: 1 }>({ x: 1 }, { x: 1 }), stored.isWritten<3>(3), stored.isWritten(3.0), stored.isWritten({ x: 2.0 }), stored.isUnit({ x: 1 }, { x: 1.0 }), stored.isChanged(1, 2));

// Afterwards, the types still contain the values.
const narrow = <T extends bigint | string>(item: T, other: double | string): string => {
    if (item === other) {
        const same: bigint | string = item;
        return match(other, (n: double) => `number ${n} ${same}`, (s: string) => `text ${s}`);
    }
    return "different";
};
console.log("narrowing", narrow<1>(1, 1.0), narrow<bigint>(1, 1.0), narrow("a", "a"));


//// [places.js]
import { equal as __equal } from "./ts-static-runtime.mjs";
// Literals in a type argument count as literals in `===`, as in the same function written for the type argument.
export const count = () => { };
export const isSame = (a, b) => __equal(a, b);
//// [main.js]
import { equal as __equal, equalLiteral as __equalLiteral, toDecimal as __toDecimal } from "./ts-static-runtime.mjs";
import { Email as __Email } from "./main.classes.mjs";
import { count, isSame } from "./places.js";
const cells = [{ row: 0n }, { row: 1n }];
const place = { row: 1.0 };
const countCells = (items, item) => BigInt(items.filter(i => __equal(i, item, { row: (a, b) => a == b })).length);
console.log("cells", countCells(cells, place), count_1(cells, place), count_1(cells, place));
// All of these share a version, in which nothing widens.
console.log("no literals", count_2([{ row: 1.0 }], place), count_2([{ row: 1n }], place), count_2(["a"], place), count_2([[1.0]], place), count_2([{ row: 1.0, name: 1n }], place));
const isPlace = (item, place) => __equal(item, place, { x: (a, b) => a == b });
const one = { x: 1n };
console.log("record", __equal(one, { x: 1.0 }, { x: (a, b) => a == b }), isPlace(one, { x: 1.0 }), isPlace(one, { x: 1.0 }), isPlace(one, { x: 2.0 }));
const isNumber = (item, n) => item == n;
const isNumber_1 = (item, n) => __equalLiteral(n, item);
const isNumber_2 = (item, n) => __equal(item, n);
console.log("number", isNumber(1n, 1.0), isNumber_1(1n, 1.0), isNumber_1("a", 1.0), isNumber_2(1n, 1.0), isNumber_2(1.0, 1.0), isNumber_2(0.0 / 0.0, 0.0 / 0.0));
// Every `bigint` in `1 | 1.0` comes from a literal, but none in `bigint | 1.0`.
console.log("several", isNumber(1n, 1.0), isNumber_2(1n, 1.0), isNumber_2(1.0, 1.0));
const isDecimal = (d, item) => !__equalLiteral(d, item);
const isDecimal_1 = (d, item) => !__equal(d, item);
const isDecimal_2 = (d, item) => !__equalLiteral(d, item, __toDecimal("0.1234567890123456789"));
console.log("decimal", isDecimal(__toDecimal(1n), 1n), isDecimal(__toDecimal(1.5), 1.5), isDecimal_1(__toDecimal(1.5), 1.5), isDecimal_1(__toDecimal(1.5), __toDecimal(1.5)), isDecimal_2(__toDecimal("0.1234567890123456789"), 0.1234567890123456789));
const isEither = (item, other) => item == other;
const isEither_1 = (item, other) => __equal(item, other);
console.log("both types", isEither(1n, 1.0), isEither(1n, 1), isEither_1(1n, 1.0), isEither_1(1, 1.0));
// Two type parameters
const areEqual = (a, b) => a == b;
const areEqual_1 = (a, b) => __equal(a, b, { x: (a, b) => a == b });
const areEqual_2 = (a, b) => __equal(a, b);
console.log("two parameters", areEqual(1n, 1.0), areEqual_1({ x: 1.0 }, { x: 1n }), areEqual_2(1n, 1.0), areEqual(1n, 1.0), areEqual_2("a", "a"));
// Inside of other types
const inList = (a, b) => __equal(a, b, {}, (a, b) => a == b);
const inList_1 = (a, b) => __equal(a, b);
console.log("list", inList([1n, 2n], [1.0, 2.0]), inList([1n, 2n], [1.0]), inList_1([1n], [1.0]));
const inTuple = (a, b) => __equal(a, b, { "1": (a, b) => a == b });
const inTuple_1 = (a, b) => __equal(a, b);
console.log("tuple", inTuple(["a", 1n], ["a", 1.0]), inTuple_1(["a", 1n], ["a", 1.0]));
const inRest = (a, b) => __equal(a, b, { "0": (a, b) => a == b });
const inRest_1 = (a, b) => __equal(a, b);
console.log("rest element", inRest([1n, 2n], [1.0, 2n]), inRest_1([1n, 2n], [1.0, 2n]));
const inDictionary = (a, b) => __equal(a, b, { home: (a, b) => a == b });
const inDictionary_1 = (a, b) => __equal(a, b);
console.log("dictionary", inDictionary({ home: 1n }, { home: 1.0 }), inDictionary_1({ home: 1n }, { home: 1.0 }), inDictionary({}, { home: 1.0 }));
const isEntry = (a, b) => __equal(a, b, { a: (a, b) => a == b });
const isEntry_1 = (a, b) => __equal(a, b, {}, (a, b) => a == b);
console.log("entries", isEntry({ a: 1n }, { a: 1.0 }), isEntry_1({ b: 1n }, { b: 1.0 }));
const isNote = (a, b) => __equal(a, b, { value: (a, b) => a == b });
const isNote_1 = (a, b) => __equal(a, b);
console.log("optional", isNote({ value: 1n }, { value: 1.0 }), isNote({}, {}), isNote_1({ value: 1n }, { value: 1.0 }));
const isShape = (a, b) => ((a, b) => (__equal(a, b) || __equal(a, b, { kind: (a, b) => a === "a" && a === b, x: (a, b) => a == b })))(a, b);
console.log("union", isShape({ kind: "a", x: 1n }, { kind: "a", x: 1.0 }), isShape({ kind: "b", x: 1n }, { kind: "b", x: 1.0 }));
const isTree = (a, b) => __equal(a, b, { children: function same_1(a, b) { return __equal(a, b, {}, function same_2(a, b) { return __equal(a, b, { children: same_1, value: (a, b) => a == b }); }); }, value: (a, b) => a == b });
const isTree_1 = (a, b) => __equal(a, b);
console.log("recursive", isTree({ value: 1n, children: [{ value: 1n, children: [] }] }, { value: 1.0, children: [{ value: 1.0, children: [] }] }), isTree_1({ value: 1n, children: [] }, { value: 1.0, children: [] }));
const isFirst = (item, first) => __equal(item, first, { value: (a, b) => a == b });
const isFirst_1 = (item, first) => __equal(item, first);
console.log("growing", isFirst({ value: 1n }, { value: 1.0 }), isFirst_1({ value: 1n }, { value: 1.0 }));
class Email extends __Email {
    id;
    constructor(id) {
        super();
        this.id = id;
    }
}
const isEmail = (a, b) => __equal(a, b, { n: (a, b) => a == b });
console.log("class", isEmail({ email: new Email(1n), n: 1n }, { email: new Email(1n), n: 1.0 }));
const isMapped = (a, b) => __equal(a, b, { x: (a, b) => __equal(a, b, {}, (a, b) => a == b) });
const isMapped_1 = (a, b) => __equal(a, b);
console.log("mapped type", isMapped({ x: [1n] }, { x: [1.0] }), isMapped_1({ x: [1n] }, { x: [1.0] }));
const isPart = (id, b) => id == b;
const isPart_1 = (id, b) => id === b;
console.log("part of a type parameter", isPart(1n, 1.0), isPart_1(1n, 1.0));
const isAmount = (price, amount) => __equal(price, { ...price, amount }, { amount: (a, b) => __equalLiteral(a, b, void 0, "bigint") });
console.log("spread", isAmount({ currency: "EUR", amount: __toDecimal(1n) }, 1n), isAmount({ currency: "EUR", amount: __toDecimal(1n) }, 1.0), isAmount({ currency: "EUR", amount: __toDecimal(2n) }, 1n));
const isWidth = (box, width) => __equal(box, { ...box, width }, { width: (a, b) => a == b });
console.log("spread of a double", isWidth({ width: 1.0, name: 1n }, 1n), isWidth({ width: 2.0 }, 1n));
const isSize = (measure, size) => __equal(measure, { ...measure, size }, { size: (a, b) => __equalLiteral(a, b) });
console.log("spread of several members", isSize({ unit: "m", size: __toDecimal(1n) }, 1n), isSize({ unit: "px", size: 1n }, 1n), isSize({ unit: "px", size: 2n }, 1n));
// Through other functions
const isAny = (items, n) => BigInt(items.filter(item => isNumber(item, n)).length) > 0n;
const isAny_1 = (items, n) => BigInt(items.filter(item => isNumber_2(item, n)).length) > 0n;
console.log("through another function", isAny([1n, 2n], 2.0), isAny_1([1n, 2n], 2.0));
const isListed = (item, n) => inList([item], [n]);
const isListed_1 = (item, n) => inList_1([item], [n]);
console.log("part of a type argument", isListed(1n, 1.0), isListed_1(1n, 1.0));
const isInner = (item) => {
    const isEqualTo = (n) => item == n;
    return isEqualTo(1.0);
};
const isInner_1 = (item) => {
    const isEqualTo = (n) => __equal(item, n);
    return isEqualTo(1.0);
};
console.log("inner function", isInner(1n), isInner_1(1n), isInner_1(1.0));
const isOneIn = (cell) => count_1([cell], { row: 1.0 }) === 1n;
console.log("without type parameters", isOneIn({ row: 1n }), isOneIn({ row: 0n }));
// The constraint only allows literals, so one version is enough.
const isDigit = (digit, n) => digit == n;
const isUnit = (p, q) => __equal(p, q, { x: (a, b) => a == b });
// Some values of the constraint are never equal, but its literals are.
const isWhole = (whole, n) => whole == n;
const isWhole_1 = (whole, n) => whole === n;
console.log("constraints", isDigit(1n, 1.0), isDigit(2n, 1.0), isUnit({ x: 1n }, { x: 1.0 }), isWhole(1n, 1.0), isWhole_1(1n, 1.0));
// The `double` is written as a literal.
const isThree = (item) => item == 3.0;
const isThree_1 = (item) => item === 3.0;
console.log("literal in the function", isThree(3n), isThree_1(3n), isThree_1(3.0));
// These don't depend on literals in the type argument, so they can be stored.
const isText = (item, other) => __equal(item, other);
const isChanged = (item, old) => old !== undefined && !__equal(item, old);
const isKept = (a, b) => __equal(a, b);
const isBig = (item, n) => item === n;
const isWritten = (item) => __equalLiteral(item, 3n) || __equalLiteral(item, 1.5) || __equal(item, { x: 2n });
const isKey = (item, n) => item === n;
const isPoint = (item, point) => __equal(item, point);
const isShared = (a, b) => __equal(a, b);
const stored = { isShared, isSame, isText, isChanged, isKept, isBig, isWritten, isKey, isPoint, isDigit, isUnit };
console.log("stored", stored.isSame({ x: 1n }, { x: 1n }), stored.isWritten(3n), stored.isWritten(3.0), stored.isWritten({ x: 2.0 }), stored.isUnit({ x: 1n }, { x: 1.0 }), stored.isChanged(1n, 2n));
// Afterwards, the types still contain the values.
const narrow = (item, other) => {
    if (__equalLiteral(other, item)) {
        const same = item;
        return typeof other === "number" ? ((n) => `number ${n} ${same}`)(other) : ((s) => `text ${s}`)(other);
    }
    return "different";
};
const narrow_1 = (item, other) => {
    if (item === other) {
        const same = item;
        return typeof other === "number" ? ((n) => `number ${n} ${same}`)(other) : ((s) => `text ${s}`)(other);
    }
    return "different";
};
console.log("narrowing", narrow(1n, 1.0), narrow_1(1n, 1.0), narrow_1("a", "a"));
function count_1(items, item) { return BigInt(items.filter(i => __equal(i, item, { row: (a, b) => a == b })).length); }
function count_2(items, item) { return BigInt(items.filter(i => __equal(i, item)).length); }
//// [main.classes.mjs]
import { Class as __Class } from "./ts-static-runtime.mjs";
export class Email extends __Class {}
//// [ts-static-runtime.mjs]
// The runtime of ts-static. All files of a program share it, so that they recognise each other's values.

// All classes extend this one, also those of the program. So `v instanceof Class` tells their values apart from records.
export class Class {}

// An expected failure. Unlike an error of JavaScript, it has no stack trace.
export class Error extends Class {
    constructor(message) {
        super();
        this.message = message;
    }
}

// An exact number: `digits` times ten to the power of `exponent`. The digits are a whole number that doesn't end in a zero,
// so equal numbers have equal fields.
export class decimal extends Class {
    constructor(digits, exponent) {
        super();
        this.digits = digits;
        this.exponent = exponent;
    }
    // Writes the number as JavaScript does, but with every digit.
    toString() {
        const sign = this.digits.startsWith("-") ? "-" : "";
        const digits = this.digits.slice(sign.length);
        const point = BigInt(digits.length) + this.exponent;
        if (point <= -6n || point > 21n) {
            const fraction = digits.length > 1 ? "." + digits.slice(1) : "";
            return `${sign}${digits[0]}${fraction}e${point > 0n ? "+" : ""}${point - 1n}`;
        }
        const length = Number(point);
        if (length <= 0) return `${sign}0.${"0".repeat(-length)}${digits}`;
        return sign + (length < digits.length ? `${digits.slice(0, length)}.${digits.slice(length)}` : digits.padEnd(length, "0"));
    }
    [Symbol.for("nodejs.util.inspect.custom")](depth, options) {
        return options.stylize(this.toString(), "number");
    }
}

// Compares the contents of two values. A missing property equals `undefined`, and `NaN` equals itself. `parts` has functions that
// compare certain properties or elements, and `rest` compares all others. They don't apply to classes.
export function equal(a, b, parts = {}, rest = (a, b) => equal(a, b)) {
    if (a === b || a !== a && b !== b) return true;
    if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false;
    const equalPart = (key, x, y) => (Object.hasOwn(parts, key) ? parts[key] : rest)(x, y);
    if (Array.isArray(a) || Array.isArray(b)) {
        return Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((x, i) => equalPart(i, x, b[i]));
    }
    // Some records have no prototype, so it only matters for classes.
    if (a instanceof Class || b instanceof Class) {
        return Object.getPrototypeOf(a) === Object.getPrototypeOf(b) && Object.keys(a).every(key => equal(a[key], b[key]));
    }
    return Object.keys(a).every(key => equalPart(key, a[key], Object.hasOwn(b, key) ? b[key] : undefined)) &&
        Object.keys(b).every(key => b[key] === undefined || Object.hasOwn(a, key));
}

// Compares a value with one whose number was written as a literal, which is compared as a number of the value's type. `exact` is
// the `decimal` if the literal is rounded. If `type` is given, only numbers of this JavaScript type come from literals.
export function equalLiteral(value, literal, exact, type = typeof literal) {
    const isBigInt = typeof literal === "bigint";
    if (typeof literal !== type || !isBigInt && !Number.isFinite(literal)) return equal(value, literal);
    if (value instanceof decimal) return equal(value, exact ?? toDecimal(literal));
    return isBigInt && typeof value === "number" ? value == literal : value === literal;
}

// Converts a `bigint`, a finite number or the text of a number, which can also be written as `+1`, `1.` or `.5`.
export function toDecimal(value) {
    const [, sign, whole, fraction = "", exponent = "0"] = /^\+?(-?)(\d*)(?:\.(\d*))?(?:[eE]([-+]?\d+))?$/.exec(String(value));
    const digits = whole + fraction;
    let start = 0, end = digits.length;
    while (start < end && digits[start] === "0") start++;
    while (end > start && digits[end - 1] === "0") end--;
    if (start === end) return new decimal("0", 0n);
    return new decimal(sign + digits.slice(start, end), BigInt(exponent) + BigInt(whole.length - end));
}

// Returns a number that is less than, equal to or greater than 0, like the order of two `decimal` values. It never writes out the
// digits that an exponent stands for.
export function compare(a, b) {
    const sign = value => value.digits === "0" ? 0 : value.digits.startsWith("-") ? -1 : 1;
    const signOfA = sign(a);
    if (signOfA !== sign(b)) return signOfA - sign(b);
    if (signOfA === 0) return 0;
    const start = signOfA < 0 ? 1 : 0;
    const digitsOfA = a.digits.slice(start), digitsOfB = b.digits.slice(start);
    // The places of the first digits decide, and after that the digits themselves, which are compared from the left as texts.
    const pointOfA = BigInt(digitsOfA.length) + a.exponent, pointOfB = BigInt(digitsOfB.length) + b.exponent;
    if (pointOfA !== pointOfB) return pointOfA < pointOfB ? -signOfA : signOfA;
    return digitsOfA === digitsOfB ? 0 : digitsOfA < digitsOfB ? -signOfA : signOfA;
}

// Splits a text for an array pattern. `parts` has the index of a part for each group of the regular expression, and a function
// that reads the part from its text.
export function splitText(text, pattern, length, parts) {
    const result = new Array(length).fill(undefined);
    const groups = pattern.exec(text);
    parts.forEach(([index, read], i) => {
        const group = groups[i + 1];
        if (group !== undefined) result[index] = read === undefined ? group : read(group);
    });
    return result;
}

// Used if the first of several values can be a text with a `%`, which JavaScript would take as a format.
export const console = {
    log(...values) {
        if (typeof values[0] === "string") values.unshift("%s");
        globalThis.console.log(...values);
    },
};

export const JSON = {
    parse(text) {
        try {
            return globalThis.JSON.parse(text, (key, value, context) => typeof value === "number" ? toDecimal(context.source) : value);
        }
        catch (error) {
            // Everything else is a panic, such as valid JSON that is nested too deeply.
            if (error instanceof SyntaxError) return new Error(error.message);
            throw error;
        }
    },
};

export function toDouble(value) {
    return Number(`${value.digits}e${value.exponent}`);
}

const maximumDigits = 1_000_000n;

// The exponent can be so large that the result wouldn't fit into memory, so its size is checked first.
export function toBigint(value) {
    const sign = value.digits.startsWith("-") ? "-" : "";
    const digits = value.digits.slice(sign.length);
    const length = BigInt(digits.length) + value.exponent;
    if (length > maximumDigits) return new Error(`A bigint can't be made from a number with more than ${maximumDigits} digits`);
    if (length < 0n) return 0n;
    const whole = digits.slice(0, Number(length)).padEnd(Number(length), "0");
    const rounded = BigInt(whole) + (digits[Number(length)] >= "5" ? 1n : 0n);
    return sign ? -rounded : rounded;
}

// Only Node.js has files and arguments. The rest of the runtime also works elsewhere.
export const commandLineArguments = globalThis.process?.argv.slice(2) ?? [];

export function readTextFile(path) {
    let bytes;
    try {
        bytes = process.getBuiltinModule("node:fs").readFileSync(path);
    }
    catch (error) {
        return new Error(error.message);
    }
    try {
        return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    }
    catch {
        return new Error(`'${path}' is not a UTF-8 text file, or it is too large`);
    }
}
