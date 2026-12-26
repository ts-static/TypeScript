// `[]` has the type `[]`, as `3` has the type `3`. It converts to every list and to every tuple without required elements.

// @module: esnext

export {};

type Named = { id: bigint; name: string };
type F = () => string;
type G = () => bigint;

// Variables and records
const empty = [];
const names: string[] = empty;
const text = match(empty, (_: []) => "empty");
const state = { items: [] };
const same: { items: [] } = state;
const numbers: { items: double[] } = state;
const optional: [string?] = empty;
const dictionary: { [name: string]: string[] } = { a: empty, ...{ b: [] } };
const functions: F[] | G[] = empty;
const { items } = state;
const later: { items: string[]; n: bigint } = { ...{ items: [], n: 1 }, items: ["x"] };
console.log("variables", names, text, same, numbers, optional, dictionary, functions.length, items, later);

// Nested lists
type Tree = { value: bigint; children: Tree[] };
const leaf = { value: 1, children: [] };
const tree: Tree = { value: 2, children: [leaf, { value: 3, children: [leaf] }] };
const nested = [[], [1]];
const nestedLater = [["x"], []];
const onlyEmpty = [[], []];
const lists: bigint[][] = nested;
const texts: string[][] = onlyEmpty;
const records = [{ list: [] }, { list: ["x"] }];
console.log("nested", tree, lists, nestedLater, texts, records);

// Choices, spreads and reads
const choose = (use: boolean) => use ? [] : ["x"];
const chosen: string[] = choose(true);
const orEmpty = (list: string[] | undefined) => list ?? [];
const branches = (use: boolean) => { if (use) { return []; } return [1]; };
const result = () => [];
const ofResult: string[] = result();
const withDefault = ({ list = [] }: { list?: string[] }): string[] => list;
const spread = [...empty, 1, ...[]];
const spreadEmpty: string[] = [...empty, ...[]];
console.log("choices", chosen, choose(false), orEmpty(undefined), orEmpty(["y"]), branches(true), branches(false), ofResult);
console.log("spreads", withDefault({}), spread, spreadEmpty, empty.length, empty.map(x => 1));

// Equality
const xs = ["x"];
console.log("equality", empty === [], xs === [], names === empty, state === { items: [] }, numbers === state);

// Type arguments: a type parameter isn't widened to its constraint.
const sorted = <T extends { id: bigint }>(list: T[]): T[] => list;
const direct: Named[] = sorted([]);
const variable = sorted([]);
const throughVariable: Named[] = variable;
const ofVariable: Named[] = sorted(empty);
const identity = <T>(value: T): T => value;
const inferred: [] = identity([]);
const explicit: string[] = identity<string[]>([]);
const both = <T>(a: T[], b: T[]): T[] => [...a, ...b];
const pair = <T>(a: T, b: T): T[] => [a, b];
const keep = <T extends { list: string[] }>(value: T): T => value;
const constrained = <T extends string[]>(value: T): T => value;
const none = <T>(values: T[]) => match(values, (_: []) => [], ([first, ...rest]: [T, ...T[]]) => rest);
const fold = <T, R>(values: T[], start: R, f: (result: R, value: T) => R): R =>
    match(values, ([first, ...rest]: [T, ...T[]]) => fold(rest, f(start, first), f), _ => start);
console.log("type arguments", direct, throughVariable, ofVariable, inferred, explicit, both([], ["x"]), both([], []), pair([], [1]));
console.log("constraints", keep({ list: [] }), constrained([]), none(["a", "b"]), none<string>([]), fold<bigint, bigint[]>([1, 2], [], (list, n) => [...list, n]));

// `match`
const first = (list: string[]): string => match(list, (_: []) => "nothing", ([first, ...rest]: [string, ...string[]]) => first);
const handlers = (value: null | string) => match(value, (n: null) => [], (s: string) => [s]);
const generic = <T>(value: T): string => match(value, (_: []) => "empty", rest => "other");
console.log("match", first([]), first(empty), first(["a"]), handlers(null), handlers("x"), generic([]), generic(empty), generic(["x"]), match([], (list: string[]) => list.length));
