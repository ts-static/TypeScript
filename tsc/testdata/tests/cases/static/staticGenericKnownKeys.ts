// A read with a generic key gives the same value as the same read written for the actual types. If the key can find a known key of
// a dictionary, the value is converted to the type of the entries, unless the type of the key still tells which one it is.

// @module: esnext

// @filename: read.ts
export const read = <T, K extends keyof T>(values: T, key: K): T[K] => values[key];

// @filename: main.ts
import { read as readOfOtherFile } from "./read.js";

type Prices = { shipping: 5; [item: string]: double };
const prices: Prices = { shipping: 5, tea: 2.5 };
const item: string = "shipping";
const read = <T, K extends keyof T>(values: T, key: K): T[K] => values[key];

// A literal widens only when the read forgets its type.
const five: 5 = read(prices, "shipping");
const forgotten: double | undefined = read<Prices, string>(prices, "shipping");
console.log("literal", five, forgotten, read(prices, item), read(prices, "tea"), read<Prices, "shipping" | "tea">(prices, "shipping"));
console.log("other file", readOfOtherFile(prices, "shipping"), readOfOtherFile(prices, item));
const record: { a: 1; b: double } = { a: 1, b: 2 };
console.log("record", read(record, "a"), read<{ a: 1; b: double }, "a" | "b">(record, "a"), read(record, "b"));

// The object or the key is known in part.
const byConstraint = <T extends Prices, K extends string>(values: T, key: K) => values[key];
const ofPrices = <K extends string>(key: K) => prices[key];
const ofPart = <T extends { prices: Prices }, K extends string>(values: T, key: K) => values.prices[key];
const anyKey = <T>(values: T, key: keyof T): T[keyof T] => values[key];
const intersection = <T, K extends keyof (T & { own: 1 })>(values: T & { own: 1 }, key: K) => values[key];
console.log("constraint", byConstraint(prices, "shipping"), byConstraint(prices, item), ofPrices("shipping"), ofPrices(item));
console.log("part", ofPart({ prices }, "shipping"), ofPart({ prices }, item), anyKey(prices, item));
console.log("intersection", intersection<{ [key: string]: double }, string>({ own: 1 }, "own"), intersection<{ [key: string]: double }, "own">({ own: 1 }, "own"));
const written = (values: { own: 1 } & { [key: string]: double }, key: string) => values[key];
console.log("without generic code", written({ own: 1 }, "own"));
const template = <K extends `a${string}`>(values: { a1: 1; b: "s"; [key: `a${string}`]: double }, key: K) => values[key];
console.log("template", template<`a${string}`>({ a1: 1, b: "s" }, "a1"), template({ a1: 1, b: "s" }, "a1"));
const amounts = <K extends string>(values: { a: 1.5; [key: string]: decimal }, key: K) => values[key];
console.log("decimal", amounts<string>({ a: 1.5 }, "a") === 1.5, amounts({ a: 1.5 }, "a"));

// Around the read
const optional = <T, K extends keyof T>(values: T | undefined, key: K) => values?.[key];
const inLiteral = <T, K extends keyof T>(values: T, key: K) => ({ value: values[key], list: [values[key]], isMissing: values[key] === undefined });
const byDefault = <T, K extends keyof T>(values: T, key: K, other: T[K]) => values[key] ?? other;
const matched = <T, K extends keyof T>(values: T, key: K) => match(values[key], (u: undefined) => "none", rest => [rest]);
const twice = <K extends string>(values: { [key: string]: Prices }, key: K, item: K) => values[key]?.[item];
console.log("optional", optional<Prices, string>(prices, "shipping"), optional<Prices, string>(undefined, "shipping"), optional<Prices, "shipping">(prices, "shipping"));
console.log("literals", inLiteral(prices, item), inLiteral(prices, "shipping"), inLiteral<Prices, string>(prices, "z"));
console.log("operators", byDefault<Prices, string>(prices, "shipping", 1), byDefault<Prices, string>(prices, "z", 1), matched(prices, item), matched(prices, "shipping"));
console.log("twice", twice({ shipping: prices }, item, item));

// Calls inside of other generic functions, and functions that are used as values
const inner = <T, K extends keyof T>(values: T, key: K) => {
    const again = <L extends keyof T>(other: L) => [values[key], values[other]];
    return again<K>(key);
};
const outer = <T extends Prices>(values: T, key: string) => read<T, string>(values, key);
const curried = <T, K extends keyof T>(key: K) => (values: T): T[K] => values[key];
const asValue: (values: Prices, key: string) => double | undefined = read;
const instantiated = read<Prices, string>;
console.log("inner", inner(prices, item), inner(prices, "shipping"), outer(prices, "shipping"));
console.log("values", curried<Prices, string>("shipping")(prices), asValue(prices, "shipping"), instantiated(prices, "shipping"));
const mapped = <T, K extends keyof T>(values: { [P in keyof T]: { v: T[P] } }, key: K) => values[key];
console.log("mapped", mapped<Prices, string>({ shipping: { v: 5 } }, "shipping"), mapped<Prices, "shipping">({ shipping: { v: 5 } }, "shipping"));

// Records lose the properties that the type of the entries doesn't declare.
type Item = { price: double };
type Items = { tea: { price: 3; origin: string }; [name: string]: Item };
const items: Items = { tea: { price: 3, origin: "Assam" }, milk: { price: 1 } };
const name: string = "tea";
const tea: { price: 3; origin: string } = read(items, "tea");
console.log("records", tea, read(items, name), read(items, "milk"));
console.log("some keys", read<Items, "tea" | "milk">(items, "tea"), read(items, name) === { price: 3 });

// Functions get the labels that the type `T[K]` needs.
type OnNumber = () => bigint;
type OnText = () => string;
type Handlers = { first: OnNumber; [name: string]: OnNumber | OnText };
const show = (f: OnNumber | OnText | undefined): string => match(f, (g: OnNumber) => `number ${g() + 1}`, (g: OnText) => `text ${g()}`, (u: undefined) => "none");
const handlers: Handlers = { first: () => 1, second: () => "b", third: () => 3 };
const ofHandlers = <K extends string>(key: K) => show(handlers[key]);
const inConstraint = <T extends { handlers: Handlers }, K extends string>(v: T, key: K) => show(v.handlers[key]);
for (const key of ["first", "second", "third", "z"]) console.log("labels", show(read(handlers, key)), ofHandlers(key), inConstraint({ handlers }, key));
console.log("known", show(read(handlers, "first")), read(handlers, "first")(), show(read<Handlers, "first" | "second">(handlers, "first")));
const pair: { a: OnNumber; b: OnText } = { a: () => 1, b: () => "b" };
const names: ("a" | "b")[] = ["a", "b"];
for (const key of names) console.log("labels in a record", show(read(pair, key)));
type Nested = { a: { run: OnNumber; x: bigint }; [key: string]: { run: OnNumber | OnText } };
const nested: Nested = { a: { run: () => 1, x: 1 }, b: { run: () => "b" } };
for (const key of ["a", "b"]) console.log("labels in records", show(read(nested, key)?.run));

// These need no versions, so they can still be stored while they are generic.
export const stored = {
    literals: <T extends { a: bigint; b: string }, K extends "a" | "b">(values: T, key: K) => values[key],
    single: <T, K extends "a">(values: { a: T }, key: K) => values[key],
    sameEntries: <T, K extends keyof T>(values: { [P in keyof T]: bigint }, key: K) => values[key],
    dictionary: <T, K extends string>(values: { [key: string]: T }, key: K) => values[key],
    known: <K extends string>(values: { a: OnNumber; [key: string]: OnNumber }, key: K) => values[key],
    length: <T extends string[], K extends "length">(values: T, key: K) => values[key],
};
console.log("stored", stored.literals({ a: 1, b: "s" }, "b"), stored.dictionary({ a: 1 }, "a"), stored.sameEntries<Prices, string>({ shipping: 2 }, "shipping"));
