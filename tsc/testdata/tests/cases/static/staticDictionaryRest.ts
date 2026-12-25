// The rest of a dictionary next to a computed key forgets every named key that the computed key could match. Their values are
// converted to the type of the entries.

// @module: esnext

export {};

type Prices = { shipping: 5; [item: string]: double };
type Plain = { [item: string]: double };
const prices: Prices = { shipping: 5, tea: 2.5 };
const without = (prices: Prices, item: string): Plain => {
    const { [item]: _, ...rest } = prices;
    return rest;
};
console.log(without(prices, "tea"), without(prices, "shipping"), without(prices, "milk"));
const inferred = (prices: Prices, item: string) => { const { [item]: price, ...rest } = prices; return { price, rest }; };
const plain: Plain = inferred(prices, "tea").rest;
console.log(inferred(prices, "tea"), inferred(prices, "shipping"), plain);

// Without named keys, the type stays the same for every type of key.
const plainRest = (prices: Plain, item: string): Plain => { const { [item]: _, ...rest } = prices; return rest; };
const twoKeys = (prices: Plain, item: "tea" | "milk"): Plain => { const { [item]: _, ...rest } = prices; return rest; };
const genericKey = <K extends string>(prices: Plain, item: K): Plain => { const { [item]: _, ...rest } = prices; return rest; };
const genericEntries = <V>(values: { [key: string]: V }, key: string): { [key: string]: V } => { const { [key]: _, ...rest } = values; return rest; };
const drinks: Plain = { tea: 2.5, milk: 1.5 };
console.log("plain", plainRest(drinks, "tea"), twoKeys(drinks, "milk"), genericKey(drinks, "tea"), genericKey<string>(drinks, "z"), genericEntries({ a: "x", b: "y" }, "a"));

// A named key that the computed key can't match stays, and so does its type.
const keepsShipping = (prices: Prices, item: "tea" | "milk"): Prices => { const { [item]: _, ...rest } = prices; return rest; };
const kept: 5 = keepsShipping(prices, "tea").shipping;
const keepsByTemplate = (values: { a1: 1; b: "s"; [key: `a${string}`]: double }, key: `a${string}`): { b: "s"; [key: `a${string}`]: double } => {
    const { [key]: _, ...rest } = values;
    return rest;
};
const genericTea = <K extends "tea" | "milk">(prices: Prices, item: K): Prices => { const { [item]: _, ...rest } = prices; return rest; };
console.log("kept", keepsShipping(prices, "tea"), kept, keepsByTemplate({ a1: 1, a2: 2, b: "s" }, "a2"), keepsByTemplate({ a1: 1, b: "s" }, "a1"), genericTea(prices, "tea"));

// Several keys: one with a fixed name is left out as before.
const named = (values: { a: double; b: 1; [key: string]: double }, key: string): Plain => { const { a, [key]: _, ...rest } = values; return rest; };
const fixed = (prices: Prices, item: string): Plain => { const { ["tea"]: tea, [item]: _, ...rest } = prices; return rest; };
const two = (prices: Prices, first: string, second: string): Plain => { const { [first]: _, [second]: other, ...rest } = prices; return rest; };
console.log("several", named({ a: 0, b: 1, c: 2 }, "c"), fixed(prices, "z"), two({ shipping: 5, tea: 1, milk: 2 }, "tea", "milk"));

// Records in the entries lose the properties that the type of the entries doesn't declare.
type Item = { price: double };
type Items = { tea: { price: 3; origin: string }; [name: string]: Item };
const items: Items = { tea: { price: 3, origin: "Assam" }, milk: { price: 1 } };
const withoutItem = (items: Items, name: string): { [name: string]: Item } => { const { [name]: _, ...rest } = items; return rest; };
const priceOf = (items: Items, name: string) => { const { [name]: { price } = { price: 0.5 }, ...rest } = items; return { price, rest }; };
console.log("records", withoutItem(items, "milk"), withoutItem(items, "tea"), withoutItem(items, "milk") === { tea: { price: 3 } });
console.log("nested in the key", priceOf(items, "milk"), priceOf(items, "z"));

// Decimals, unions of dictionaries, and entries that mention `undefined`
const amounts = (values: { a: 1.5; [key: string]: decimal }, key: string): { [key: string]: decimal } => { const { [key]: _, ...rest } = values; return rest; };
const either = (values: Prices | { name: "x"; [key: string]: string }, key: string): Plain | { [key: string]: string } => { const { [key]: _, ...rest } = values; return rest; };
const known = (values: { a: undefined; [key: string]: double | undefined }, key: string) => { const { [key]: _, ...rest } = values; return rest; };
console.log("others", amounts({ a: 1.5, b: 2 }, "b") === { a: 1.5 }, either(prices, "tea"), either({ name: "x", b: "y" }, "b"), known({ a: undefined }, "b"));

// All places of a pattern
const byDefault = (prices: Prices, item: string) => { const { [item]: price = 0.25, ...rest } = prices; return [price, rest] as const; };
const nested = (v: { prices: Prices; id: bigint }[], item: string) => { const [{ prices: { [item]: _, ...rest }, id } = { prices, id: 0 }] = v; return { rest, id }; };
const parameter = (item: string, { [item]: _, ...rest }: Prices): Plain => rest;
const optional = (v: { prices?: Prices }, item: string): Plain => { const { prices: { [item]: _, ...rest } = prices } = v; return rest; };
const handler = (v: Prices | null, item: string): Plain => match(v, (n: null) => ({}), ({ [item]: _, ...rest }: Prices) => rest);
const loop = (all: Prices[], item: string) => { for (const { [item]: _, ...rest } of all) console.log("loop", rest); };
console.log("places", byDefault(prices, "tea"), byDefault(prices, "z"), nested([{ prices, id: 1 }], "tea"), nested([], "shipping"));
console.log("places", parameter("tea", prices), optional({}, "tea"), optional({ prices: { shipping: 5 } }, "tea"), handler(prices, "tea"), handler(null, "tea"));
loop([prices, { shipping: 5 }], "tea");

// Generic code around it
const ofConstraint = <T extends { prices: Prices }>(v: T, item: string): Plain => { const { [item]: _, ...rest } = v.prices; return rest; };
const inVersion = <T>(values: { a: { v: T; w: 1 }; [key: string]: { v: T } }, key: string): { [key: string]: { v: T } } => { const { [key]: _, ...rest } = values; return rest; };
console.log("generic", ofConstraint({ prices }, "tea"), inVersion<string>({ a: { v: "s", w: 1 }, b: { v: "t" } }, "b"));

// Functions get the labels that the type of the entries needs.
type OnNumber = () => bigint;
type OnText = () => string;
type Handlers = { first: OnNumber; [name: string]: OnNumber | OnText };
const show = (f: OnNumber | OnText | undefined): string => match(f, (g: OnNumber) => `number ${g() + 1}`, (g: OnText) => `text ${g()}`, (u: undefined) => "none");
const handlers: Handlers = { first: () => 1, second: () => "b" };
const withoutHandler = (handlers: Handlers, name: string): { [name: string]: OnNumber | OnText } => { const { [name]: _, ...rest } = handlers; return rest; };
const keptHandler = (handlers: Handlers, name: "second" | "third") => { const { [name]: f, ...rest } = handlers; return `${show(f)}, ${show(rest.first)}, ${show(rest["second"])}`; };
const oneOfTwo = (handlers: Handlers, name: "first" | "second") => { const { [name]: f, ...rest } = handlers; return `${show(f)}, ${show(rest["first"])}, ${show(rest["second"])}`; };
type Nested = { a: { run: OnNumber; x: 1 }; [key: string]: { run: OnNumber | OnText } };
const withoutNested = (values: Nested, key: string) => { const { [key]: _, ...rest } = values; return rest; };
for (const name of ["first", "second", "z"]) {
    const rest = withoutHandler(handlers, name);
    console.log("labels", show(rest["first"]), show(rest["second"]), show(withoutNested({ a: { run: () => 1, x: 1 } }, name)["a"]?.run));
}
console.log("labels", keptHandler(handlers, "second"), keptHandler(handlers, "third"), oneOfTwo(handlers, "first"));

// Keys that JavaScript's objects inherit
const inherited = (values: { [key: string]: string }, key: string) => { const { [key]: value = "none", ...rest } = values; return [value, rest] as const; };
console.log("inherited", inherited({ a: "x" }, "constructor"), inherited({ constructor: "c", a: "x" }, "constructor"));
