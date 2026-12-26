// @static: true
// @noImplicitReferences: true

// @filename: places.ts

// Literals in a type argument count as literals in `===`, as in the same function written for the type argument.
export const count = <T extends Data>(items: T[], item: { row: double }): bigint => items.filter(i => i === item).length;
export const isSame = <T extends Data>(a: T, b: T): boolean => a === b;

// @filename: main.ts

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
