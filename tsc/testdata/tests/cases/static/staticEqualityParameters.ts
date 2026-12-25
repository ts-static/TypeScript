// @static: true

// Type parameters without `Data` can be compared if only one side can have a function at the same place.

type Point = { x: double };
type Run = () => double;
const run = (): double => 1.0;

const isPoint = <T>(a: string | T, b: string | Point): boolean => a === b;
console.log("data", isPoint<Point>({ x: 1.0 }, { x: 1.0 }), isPoint<Point>({ x: 1.0 }, { x: 2.0 }), isPoint(run, "a"), isPoint("a", "a"));
const isSameData = <T, U extends Data>(a: string | T, b: string | U): boolean => a === b;
console.log("one parameter", isSameData<Point, Point>({ x: 1.0 }, { x: 1.0 }), isSameData(run, 1.5), isSameData(1.5, 1.5));
const areSameData = <T extends Data, U extends Data>(a: string | [T], b: string | [U]): boolean => a === b;
console.log("both", areSameData([1.5], [1.5]), areSameData([1.5], ["a"]));
const inTuple = <T>(a: string | [T], b: string | [Point]): boolean => a === b;
console.log("tuple", inTuple<Point>([{ x: 1.0 }], [{ x: 1.0 }]), inTuple([run], [{ x: 1.0 }]));
const inRecord = <T>(a: string | { value?: T }, b: string | { value?: Point }): boolean => a === b;
console.log("record", inRecord<Point>({ value: { x: 1.0 } }, { value: { x: 1.0 } }), inRecord<Point>({}, {}), inRecord({ value: run }, {}));
const isMissing = <T, U>(a: { name: string; first?: T }, b: { name: string; second?: U }): boolean => a === b;
console.log("missing", isMissing<Run, Run>({ name: "a" }, { name: "a" }), isMissing({ name: "a", first: run }, { name: "a", second: run }), isMissing<Run, Run>({ name: "a", first: run }, { name: "a" }));

// The constraints rule out that both have a function there.
const kinds = <T extends Point, U extends Run>(a: string | T, b: string | U): boolean => a === b;
console.log("kinds", kinds({ x: 1.0 }, run), kinds("a", "a"));
type First = { kind: "first"; run: Run };
const isFirst = <T extends First, U extends { kind: "second"; run: Run }>(a: string | T, b: string | U): boolean => a === b;
console.log("properties", isFirst({ kind: "first", run }, { kind: "second", run }), isFirst("a", "a"));
const isOther = <T extends First>(a: string | T, b: string | { kind: "second"; run: Run }): boolean => a === b;
console.log("one constraint", isOther({ kind: "first", run }, { kind: "second", run }), isOther("a", "a"));
const texts = <T extends string, U>(a: T | undefined, b: U | undefined): boolean => a === b;
console.log("texts", texts("a", "a"), texts("a", run), texts(undefined, undefined));
class Email {
    constructor(private text: string) {}
}
class Handler {
    constructor(private run: Run) {}
}
const classes = <T extends Email>(a: string | T, b: string | Handler): boolean => a === b;
console.log("classes", classes(new Email("a"), new Handler(run)), classes("a", "a"));
