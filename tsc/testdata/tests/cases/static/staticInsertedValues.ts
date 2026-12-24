// Only values with a text that says what they are can be inserted into a string.

const price: decimal = 1.10;
console.log(`${"a"} ${1} ${1.5} ${price} ${true}`, "a" + 1 + 1.5 + price + false);
const insert = <T extends string | bigint>(v: T) => `${v}` + v;
console.log(insert("a"), insert(1));

const errors = <T>(v: T, optional: string | undefined, nothing: null, record: { x: bigint }, list: bigint[], f: () => bigint, error: Error) => [
    `${v}`,
    `Hello ${optional}`,
    `${nothing}`,
    `${record}`,
    `${list}`,
    `${f}`,
    `${error}`,
    "Hello " + optional,
    record + "",
    `${missing}`,
];

export {};
