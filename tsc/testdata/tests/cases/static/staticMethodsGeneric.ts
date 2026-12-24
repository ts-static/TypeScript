// Reading a method of a value whose type is a type parameter also binds it.

// @module: esnext

export {};

const read = <T extends string>(v: T): () => string => v.toUpperCase;
const destructure = <T extends string>(v: T): string => {
    const { toUpperCase } = v;
    return toUpperCase();
};
const parameter = <T extends string>({ toUpperCase }: T): string => toUpperCase();
console.log(read("abc")(), destructure("abc"), parameter("abc"));

const nested = <T extends { name: string; }>(v: T): string => {
    const { name: { toUpperCase }, ...rest } = v;
    console.log(match(rest, ({ age }: { age: bigint }) => age, others => "others"));
    return toUpperCase() + v.name.toUpperCase();
};
console.log(nested({ name: "abc", age: 3 }));

const part = <T extends string>(v: { part: T; }): string => {
    const { part: { toUpperCase } } = v;
    return toUpperCase();
};
console.log(part({ part: "abc" }));

const loop = <T extends string[]>(v: T): void => {
    for (const { toUpperCase } of v) console.log(toUpperCase());
};
loop(["abc", "def"]);

const byKey = <K extends "toUpperCase">(key: K): string => "abc"[key]();
console.log(byKey("toUpperCase"));
const readByKey = <K extends "toUpperCase">(key: K) => "abc"[key];
console.log(readByKey("toUpperCase")());

const length = <K extends "length">(key: K): bigint => "abc"[key];
console.log(length("length"));
