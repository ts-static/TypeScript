// @static: true

// A comparison is only an error if the two values can never be equal. These can.

type Point = { x: double; y: double };
const isAt = <T extends Data & Point>(item: T, place: Point): boolean => item === place;
console.log("constraint", isAt({ x: 1.0, y: 2.0 }, { x: 1.0, y: 2.0 }), isAt({ x: 1.0, y: 2.0, name: "a" }, { x: 1.0, y: 2.0 }), isAt({ x: 1.0, y: 3.0 }, { x: 1.0, y: 2.0 }));
const isAtMaybe = <T extends Data & Point>(item: T, place: Point | null): boolean => place === item;
console.log("union", isAtMaybe({ x: 1.0, y: 2.0 }, { x: 1.0, y: 2.0 }), isAtMaybe({ x: 1.0, y: 2.0 }, null));
const isNamed = <T extends Data & { x: double }>(item: T, other: { x: double; name: string }): boolean => item === other;
console.log("undeclared", isNamed({ x: 1.0, name: "a" }, { x: 1.0, name: "a" }), isNamed({ x: 1.0 }, { x: 1.0, name: "a" }));
const isEither = <T extends Data & ({ kind: "a"; x: double } | { kind: "b" })>(item: T, other: { kind: "b" }): boolean => item === other;
console.log("one of the constraints", isEither({ kind: "b" }, { kind: "b" }), isEither({ kind: "a", x: 1.0 }, { kind: "b" }));

// Anything that the constraint allows
const isEqual = <T extends Data, U extends Data>(a: T, b: U): boolean => a === b;
console.log("two parameters", isEqual({ x: 1.0 }, { x: 1.0 }), isEqual("a", 1.0), isEqual(["a"], ["a"]));
const isDecimal = <T extends Data>(a: T, b: decimal): boolean => a === b;
console.log("decimal", isDecimal<decimal>(1.5, 1.5), isDecimal("a", 1.5));
const isKey = <T, U>(a: keyof T, b: keyof U): boolean => a === b;
console.log("keys", isKey<{ x: double }, { x: string }>("x", "x"), isKey<{ x: double }, { y: string }>("x", "y"));
class Email {
    constructor(private text: string) {}
}
const isEmail = <T extends Data>(a: T, b: Email): boolean => a === b;
console.log("class", isEmail(new Email("a"), new Email("a")), isEmail({ text: "a" }, new Email("a")));
const isRest = <T extends Data>(a: { [K in keyof T]: string }, b: { x: string }): boolean => a === b;
console.log("mapped type", isRest<{ x: double }>({ x: "a" }, { x: "a" }), isRest<{ y: double }>({ y: "a" }, { x: "a" }));

// Inside of other values
const inList = <T extends Data & Point>(a: T[], b: Point[]): boolean => a === b;
console.log("list", inList([{ x: 1.0, y: 2.0 }], [{ x: 1.0, y: 2.0 }]), inList([{ x: 1.0, y: 2.0 }], []));
const inTuple = <T extends Data & Point>(a: [T, bigint], b: [Point, bigint]): boolean => a === b;
console.log("tuple", inTuple([{ x: 1.0, y: 2.0 }, 1], [{ x: 1.0, y: 2.0 }, 1]), inTuple([{ x: 1.0, y: 2.0 }, 1], [{ x: 1.0, y: 2.0 }, 2]));
const inDictionary = <T extends Data & Point>(a: { [key: string]: T }, b: { home: Point }): boolean => a === b;
console.log("dictionary", inDictionary({ home: { x: 1.0, y: 2.0 } }, { home: { x: 1.0, y: 2.0 } }), inDictionary<Point>({}, { home: { x: 1.0, y: 2.0 } }));

// A constraint with an optional property
const isNote = <T extends Data & { note?: string }>(a: T, b: { note: string }): boolean => a === b;
console.log("optional", isNote({ note: "a" }, { note: "a" }), isNote({}, { note: "a" }));
const isPlain = <T extends Data & { note?: string }>(a: T, b: { note?: double }): boolean => a === b;
console.log("both missing", isPlain({}, {}), isPlain({ note: "a" }, {}), isPlain({}, { note: 1.0 }));

// Both can be missing or empty.
const isSame = (draft: { note?: string }, sent: { note?: double }): boolean => draft === sent;
console.log("two optional", isSame({}, {}), isSame({ note: "a" }, {}), isSame({ note: "a" }, { note: 1.0 }));
const areEmpty = (texts: string[], counts: double[]): boolean => texts === counts;
console.log("empty lists", areEmpty([], []), areEmpty(["a"], [1.0]));
const areEmptyEntries = (texts: { [key: string]: string }, counts: { [key: string]: double }): boolean => texts === counts;
console.log("empty dictionaries", areEmptyEntries({}, {}), areEmptyEntries({ a: "b" }, { a: 1.0 }));
const isEmptyList = (texts: string[], none: []): boolean => texts === none;
console.log("empty list", isEmptyList([], []), isEmptyList(["a"], []));
const hasNoRest = (a: [string, ...double[]], b: [string, ...string[]]): boolean => a === b;
console.log("rest", hasNoRest(["a"], ["a"]), hasNoRest(["a", 1.0], ["a", "b"]));
const endsAlike = <T extends string[]>(a: [...T, bigint], b: [string, bigint]): boolean => a === b;
console.log("end", endsAlike<["a"]>(["a", 1], ["a", 1]), endsAlike<["a"]>(["a", 1], ["a", 2]));

// Several types of keys
type Mixed = { [key: string]: double | string; [key: `count-${string}`]: double };
const isMixed = (a: Mixed, b: { "count-a": double }): boolean => a === b;
console.log("mixed keys", isMixed({ "count-a": 1.0 }, { "count-a": 1.0 }), isMixed({ "count-a": 1.0, b: "a" }, { "count-a": 1.0 }));

// Recursive types
type Tree = { name: string; note?: string; children: Tree[] };
type Counted = { name: string; note?: double; children: Counted[] };
const isTree = (a: Tree, b: Counted): boolean => a === b;
console.log("recursive", isTree({ name: "a", children: [{ name: "b", children: [] }] }, { name: "a", children: [{ name: "b", children: [] }] }), isTree({ name: "a", note: "b", children: [] }, { name: "a", children: [] }));
const isNode = <T extends Data & { name: string }>(a: T, b: Tree): boolean => a === b;
console.log("recursive and generic", isNode<Tree>({ name: "a", children: [] }, { name: "a", children: [] }), isNode({ name: "a" }, { name: "a", children: [] }));

type Growing<T> = { value: T; next?: Growing<T[]> };
const isGrowing = <T extends Data>(a: T | undefined, b: Growing<double> | undefined): boolean => a === b;
console.log("growing", isGrowing<Growing<double>>({ value: 1.0 }, { value: 1.0 }), isGrowing({ value: 1.0, name: "a" }, { value: 1.0 }));

// A whole value can be compared with `undefined` or `null`.
const isNothing = (name: string): boolean => name === undefined || null === name;
const isNothingOf = <T>(value: T, items: string[]): boolean => value === undefined || items === null;
console.log("nothing", isNothing("a"), isNothingOf(1, []), isNothingOf(undefined, []));

// A literal widens next to the value of a type parameter, also inside of a record.
const isOne = <T extends Data>(a: T, b: { x: 1 }): boolean => a === b;
const stored: (<T extends Data>(a: T, b: { x: 1 }) => boolean)[] = [isOne];
console.log("literal", isOne({ x: 1.0 }, { x: 1 }), isOne<{ x: bigint }>({ x: 1 }, { x: 1 }), isOne({ x: 2.0 }, { x: 1 }), isOne("a", { x: 1 }));
const isOneOrText = <T extends Data>(a: string | T, b: string | { x: 1 }[]): boolean => a === b;
console.log("literal in a list", isOneOrText([{ x: 1.0 }], [{ x: 1 }]), isOneOrText("a", "a"));
const isWidened = <T extends Data>(a: T | { x: 1 }, b: { x: double }): boolean => a === b;
console.log("version", isWidened<string>({ x: 1 }, { x: 1.0 }), isWidened<{ x: double }>({ x: 1.0 }, { x: 1.0 }));
const areOnes = <T extends Data>(a: { [K in keyof T]: 1 }, b: { [key: string]: double }): boolean => a === b;
console.log("literal in a mapped type", areOnes<{ x: string }>({ x: 1 }, { x: 1.0 }), areOnes<{ x: string }>({ x: 1 }, { x: 2.0 }));

// After the comparison, `a` still has the type `T`.
const either = <T extends string, U extends string>(a: T, b: U): string => {
    if (a === b) {
        const same: string = a;
        return same;
    }
    return `${a} ${b}`;
};
console.log("narrowing", either("a", "a"), either("a", "b"));

// The constraint `{}` accepts only records and dictionaries, so only one side can have a function.
type Run = () => double;
const isRecord = <T extends {}>(a: string | T, b: string | Run): boolean => a === b;
const isRecordOrList = <T extends {}, U extends Run[]>(a: string | T, b: string | U): boolean => a === b;
console.log("empty constraint", isRecord({ x: 1.0 }, () => 1.0), isRecord("a", "a"), isRecordOrList({ x: 1.0 }, [() => 1.0]));
