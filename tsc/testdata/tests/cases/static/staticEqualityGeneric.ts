// @static: true

type Point = { x: double; y?: string };

const same = <T extends Data>(v: T, w: T): boolean => v === w;
const isAbsent = <T extends Data>(v: T | undefined, w: T): boolean => v !== w;
const nan = 0.0 / 0.0;
console.log(same("a", "a"), same(nan, nan), same({ x: 1.0, y: "a" }, { x: 1.0, y: "a" }), same([1, 2], [1, 3]), same<Point | undefined>(undefined, { x: 1.0 }), isAbsent(undefined, 1), isAbsent<bigint>(1, 1));

const contains = <T extends Data>(list: T[], value: T): boolean => list.filter(v => v === value).length > 0;
console.log(contains([{ x: 1.0 }, { x: 2.0 }], { x: 2.0 }), contains<Json>([null, 1.5], 1.5), contains(["a"], "b"), contains([[nan]], [nan]));

// The constraint can also require properties.
const sameItem = <T extends Data & { id: bigint }>(v: T, w: T): boolean => v === w && v.id === w.id;
const byId = <T extends { id: bigint } & Data>(list: T[], id: bigint, other: T): T[] => list.filter(v => v.id === id && v !== other);
console.log(sameItem({ id: 1, name: "a" }, { id: 1, name: "a" }), sameItem({ id: 1, name: "a" }, { id: 1, name: "b" }), byId([{ id: 1, x: 1.0 }, { id: 1, x: 2.0 }], 1, { id: 1, x: 1.0 }));

// One type parameter can depend on another.
const unique = <T extends Data>(list: T[]): T[] => match(list, ([]: []) => [], ([first, ...rest]: [T, ...T[]]) => [first, ...unique(rest.filter(v => v !== first))]);
const pairs = <T extends Data, U extends T>(v: T, w: U, x: U): boolean[] => [same<T>(v, w), w === x, { v } === { v: w }];
console.log(unique([1.5, 2.5, 1.5]), unique([["a"], ["b"], ["a"]]), pairs<Point, Point>({ x: 1.0 }, { x: 1.0 }, { x: 2.0 }));

// Types that contain a type parameter.
const samePair = <T extends Data>(v: [T, T[]], w: [T, T[]]): boolean => v === w;
const sameWithout = <T extends Data & { x: double }>(v: T, w: T): boolean => ({ ...v, x: 0.0 }) === { ...w, x: 0.0 };
console.log(samePair(["a", ["b"]], ["a", ["b"]]), sameWithout({ x: 1.0, y: "a" }, { x: 2.0, y: "a" }));

// Constraints that rule functions out by themselves need no `Data`.
const sameText = <T extends string | double>(v: T, w: T): boolean => v === w;
const sameJson = <T extends Json>(v: T, w: T): boolean => v === w;
console.log(sameText("a", "a"), sameText(nan, nan), sameJson([null], [null]));

// Comparing with a primitive needs no constraint.
const isThree = <T>(v: T): boolean => v === 3;
const isHalf = <T>(v: T): boolean => v === 0.5;
const isText = <T extends Data>(v: T): boolean => v === "3";
const three: bigint = 3;
const decimalThree: decimal = 3;
console.log(isThree(three), isThree(3.0), isThree(decimalThree), isThree("3"), isThree(() => 3), isHalf<decimal>(0.5), isHalf(0.5), isText("3"), isText(three));

// Generic functions as values.
const equal: (v: Point, w: Point) => boolean = same;
const equalLists: <T extends Data>(v: T[], w: T[]) => boolean = same;
console.log(equal({ x: 1.0 }, { x: 1.0 }), equalLists([1], [1]));

// A value that is only known by a constraint can have more properties, which don't count.
const sameInner = <T extends { inner: { x: double } }>(v: T, w: T): boolean => v.inner === w.inner;
console.log(sameInner({ inner: { x: 1.0, y: 1.0 } }, { inner: { x: 1.0, y: 2.0 } }));
type Box<T extends Data> = { value: T };
const sameBox = <T extends Data>(v: Box<T>, w: Box<T>): boolean => v === w;
console.log(sameBox({ value: "a" }, { value: "a" }));

// Types that contain ever larger types.
type Growing<T> = { value: T; next?: Growing<T[]> };
const sameGrowing = (v: Growing<double>, w: Growing<double>): boolean => v === w;
const sameGrowingOf = <T extends Data>(v: Growing<T>, w: Growing<T>): boolean => v === w;
const isSameOrAbsent = (v: Growing<double> | undefined, w: Growing<double>): boolean => v === w;
const one: Growing<double> = { value: 1.0, next: { value: [2.0], next: { value: [[nan]] } } };
const other: Growing<double> = { value: 1.0, next: { value: [2.0], next: { value: [[4.0]] } } };
console.log(sameGrowing(one, { value: 1.0, next: { value: [2.0], next: { value: [[nan]] } } }), sameGrowing(one, other), sameGrowing(one, { value: 1.0 }));
console.log(sameGrowingOf(one, one), sameGrowingOf(one, other), sameGrowingOf<Point>({ value: { x: 1.0 } }, { value: { x: 1.0 } }), isSameOrAbsent(undefined, one), isSameOrAbsent(one, one));
console.log(same(one, one), same(one, other), same<Growing<double>[]>([one], [other]), contains([one, other], other));

// Several types can grow together, also in dictionaries, tuples and unions.
type Even<T> = { even: T; odds: { [key: string]: Odd<[T, T]> } } | null;
type Odd<T> = { odd: T | string; inner: { evens: Even<{ item: T }>[] } };
const sameEven = (v: Even<bigint>, w: Even<bigint>): boolean => v === w;
const sameEvenOf = <T extends Data>(v: Even<T>, w: Even<T>): boolean => v === w;
const makeEven = (last: bigint): Even<bigint> => ({ even: 1, odds: { a: { odd: [1, 2], inner: { evens: [null, { even: { item: [3, last] }, odds: {} }] } } } });
console.log(sameEven(makeEven(4), makeEven(4)), sameEven(makeEven(4), makeEven(5)), sameEven(null, null));

// A literal widens next to an ever larger type.
const sameCount = (v: { count: 3; list: Growing<double> }, w: { count: double; list: Growing<double> }): boolean => v === w;
console.log(sameCount({ count: 3, list: one }, { count: 3.0, list: one }), sameCount({ count: 3, list: one }, { count: 3.0, list: other }));

// The properties of a mapped type aren't known, but all of them are data.
type Names<T> = { [K in keyof T]: string };
type Record<K extends string, T> = { [P in K]: T };
const sameNames = <T>(v: Names<T>, w: Names<T>): boolean => v === w;
const sameNamesByCall = <T>(v: Names<T>, w: Names<T>): boolean => same(v, w);
const sameLists = <T extends Data>(v: { [K in keyof T]?: T[] }, w: { [K in keyof T]?: T[] }): boolean => v === w;
const sameRecord = <K extends string>(v: Record<K, double>, w: Record<K, double>): boolean => v === w;
console.log(sameNames<Point>({ x: "a" }, { x: "a" }), sameNames<Point>({ x: "a" }, { x: "b" }), sameNamesByCall<Point>({ x: "a" }, { x: "a" }));
console.log(sameLists<Point>({ x: [{ x: 1.0 }] }, { x: [{ x: 1.0 }] }), sameLists<Point>({ x: [{ x: 1.0 }] }, {}), sameRecord<"a" | "b">({ a: 1.0, b: nan }, { a: 1.0, b: nan }));

// The fields of a class are searched too, also next to an ever larger type, but not its methods.
class Counter {
    readonly count: bigint;
    readonly history: Growing<double>;
    constructor(count: bigint) {
        this.count = count;
        this.history = one;
    }
    next(): Counter {
        return new Counter(this.count + 1);
    }
}
type Counted<T> = { value: T; counter: Counter; next?: Counted<T[]> };
const sameCounted = (v: Counted<double>, w: Counted<double>): boolean => v === w;
const counted: Counted<double> = { value: 1.0, counter: new Counter(1) };
console.log(sameCounted(counted, counted), sameCounted(counted, { value: 1.0, counter: new Counter(1).next() }));

// Type arguments that are only known by a constraint. Calls of the first two are still an error, see ticket 131.
const samePart = <T extends { x: double }>(v: Growing<T["x"]>, w: Growing<T["x"]>): boolean => v === w;
const sameRest = <T extends Data>(v: Growing<Omit<T, "x">>, w: Growing<Omit<T, "x">>): boolean => v === w;
const sameChoice = <T extends Data>(v: T extends string ? Growing<double> : Growing<T>, w: T extends string ? Growing<double> : Growing<T>): boolean => v === w;
console.log(sameChoice<string>(one, one), sameChoice<string>(one, other), sameChoice<bigint>({ value: 1 }, { value: 1 }));
