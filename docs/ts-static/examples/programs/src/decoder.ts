// Decoding that says where data doesn't fit. Decoders are functions, and larger ones are made from smaller ones.

type Decoder<T> = (json: Json, path: string) => T | Error;

const expected = (what: string, path: string): Error => new Error(`${path}: expected ${what}`);

const text: Decoder<string> = (json, path) => match(json, (s: string) => s, _ => expected("a string", path));
const number: Decoder<double> = (json, path) => match(json, (d: decimal) => toDouble(d), _ => expected("a number", path));

const list = <T>(element: Decoder<T>): Decoder<T[]> => {
    const decodeFrom = (items: Json[], index: bigint, path: string): T[] | Error =>
        match(
            items,
            ([first, ...rest]: [Json, ...Json[]]) =>
                match(
                    element(first, `${path}[${index}]`),
                    (e: Error) => e,
                    v => match(decodeFrom(rest, index + 1, path), (e: Error) => e, vs => [v, ...vs]),
                ),
            _ => [],
        );
    return (json, path) => match(json, (items: Json[]) => decodeFrom(items, 0, path), _ => expected("a list", path));
};

const field = <T>(name: string, decoder: Decoder<T>): Decoder<T> => (json, path) =>
    match(
        json,
        (record: { [name: string]: Json; }) => match(record[name], (_: undefined) => new Error(`${path}: '${name}' is missing`), (value: Json) => decoder(value, `${path}.${name}`)),
        _ => expected("an object", path),
    );

// `object({ name: text, amount: number })` can't be written yet: its result is a mapped type. Fields are combined in pairs.
const both = <A, B, R>(a: Decoder<A>, b: Decoder<B>, combine: (a: A, b: B) => R): Decoder<R> => (json, path) =>
    match(
        a(json, path),
        (e: Error) => e,
        first => match(b(json, path), (e: Error) => e, second => combine(first, second)),
    );

interface Item {
    name: string;
    amount: double;
}
interface Order {
    customer: string;
    items: Item[];
}
const item: Decoder<Item> = both(field("name", text), field("amount", number), (name, amount) => ({ name, amount }));
const order: Decoder<Order> = both(field("customer", text), field("items", list(item)), (customer, items) => ({ customer, items }));

const examples = [
    `{ "customer": "Ann", "items": [{ "name": "tea", "amount": 1.5 }] }`,
    `{ "customer": "Ann", "items": [{ "name": "tea", "amount": 1.5 }, { "name": "milk", "amount": "2" }] }`,
    `{ "customer": "Ann", "items": [{ "amount": 1.5 }] }`,
    `{ "customer": null }`,
    `[`,
];
for (const example of examples) {
    console.log(match(JSON.parse(example), (_: Error) => "invalid JSON", json => match(order(json, "order"), ({ message }: Error) => message, o => o)));
}
