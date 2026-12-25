// @static: true

// Members of these unions are equal although their types have different properties or elements: a missing property equals
// `undefined`, and two empty lists are equal. Then the literals next to them still widen.

type Text = string;

const tuple = (a: Text | [{ k: undefined }, 2], b: Text | [{}, 2.0]): boolean => a === b;
console.log("tuple", tuple([{ k: undefined }, 2], [{}, 2.0]));

const optional = (a: Text | [{ k?: double }, 2 | 3], b: Text | [{}, 2.0]): boolean => a === b;
console.log("optional", optional([{}, 2], [{}, 2.0]), optional([{ k: 1.0 }, 2], [{}, 2.0]), optional([{}, 3], [{}, 2.0]));

const record = (a: Text | { p: { k: undefined }; n: 2 }, b: Text | { p: {}; n: 2.0 }): boolean => a === b;
console.log("record", record({ p: { k: undefined }, n: 2 }, { p: {}, n: 2.0 }));

const array = (a: Text | [{ k: undefined }[], 2], b: Text | [{}[], 2.0]): boolean => a === b;
console.log("array", array([[{ k: undefined }], 2], [[{}], 2.0]), array([[{ k: undefined }], 2], [[], 2.0]));

type Entries = { [key: string]: { k: undefined } };
type Empties = { [key: string]: {} };
const dictionary = (a: Text | { p: Entries; n: 2 }, b: Text | { p: Empties; n: 2.0 }): boolean => a === b;
console.log("dictionary", dictionary({ p: { x: { k: undefined } }, n: 2 }, { p: { x: {} }, n: 2.0 }), dictionary({ p: { x: { k: undefined } }, n: 2 }, { p: { y: {} }, n: 2.0 }));

type Counts = { [key: string]: double };
const recordOrDictionary = (a: Text | { p: { x: double }; n: 2 }, b: Text | { p: Counts; n: 2.0 }): boolean => a === b;
console.log("record or dictionary", recordOrDictionary({ p: { x: 1.0 }, n: 2 }, { p: { x: 1.0 }, n: 2.0 }));

const decimals = (a: Text | [{ k: undefined }, 1.5], b: Text | [{}, decimal]): boolean => a === b;
console.log("decimal", decimals([{ k: undefined }, 1.5], [{}, 1.5]));

const emptyArrays = (a: Text | [string[], 2], b: Text | [boolean[], 2.0]): boolean => a === b;
console.log("empty arrays", emptyArrays([[], 2], [[], 2.0]), emptyArrays([["a"], 2], [[true], 2.0]));

const emptyDictionaries = (a: Text | { p: { [key: string]: string }; n: 2 }, b: Text | { p: Counts; n: 2.0 }): boolean => a === b;
console.log("empty dictionaries", emptyDictionaries({ p: {}, n: 2 }, { p: {}, n: 2.0 }));

type Tree = { n: 2; note: undefined; children: Tree[] };
type Forest = { n: 2.0; children: Forest[] };
const recursive = (a: Text | [Tree, 2], b: Text | [Forest, 2.0]): boolean => a === b;
console.log("recursive", recursive([{ n: 2, note: undefined, children: [{ n: 2, note: undefined, children: [] }] }, 2], [{ n: 2.0, children: [{ n: 2.0, children: [] }] }, 2.0]));

// The type argument can be the other type.
const generic = <T extends Data>(a: Text | [T, 2], b: Text | [{ x: double }, 2.0]): boolean => a === b;
console.log("generic", generic<{ x: double }>([{ x: 1.0 }, 2], [{ x: 1.0 }, 2.0]), generic<{ x: double }>([{ x: 1.0 }, 2], [{ x: 3.0 }, 2.0]));
const twoGeneric = <T extends Data, U extends Data>(a: Text | [T, 2], b: Text | [U, 2.0]): boolean => a === b;
console.log("two generic", twoGeneric<string, string>(["a", 2], ["a", 2.0]), twoGeneric<string, double>(["a", 2], [1.0, 2.0]));
const genericText = <T extends Data>(a: boolean | [T, 2], b: boolean | [string, 2.0]): boolean => a === b;
console.log("generic text", genericText<string>(["a", 2], ["a", 2.0]));
const constrained = <T extends Data & { x: double }>(a: Text | [T, 2], b: Text | [{ x: double }, 2.0]): boolean => a === b;
console.log("constrained", constrained([{ x: 1.0 }, 2], [{ x: 1.0 }, 2.0]));

// The second member of `a` is never equal, because `y` can't be missing. So its `bigint` doesn't keep `1` from widening.
const told = (a: [{ x: double }, 1] | [{ x: double; y: string }, double | bigint], b: [{ x: double }, double]): boolean => a === b;
console.log("never equal", told([{ x: 1.0 }, 1], [{ x: 1.0 }, 1.0]), told([{ x: 1.0, y: "a" }, 1], [{ x: 1.0 }, 1.0]));
