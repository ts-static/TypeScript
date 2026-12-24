//// [tests/cases/static/staticMethodsGeneric.ts] ////

//// [staticMethodsGeneric.ts]
// Reading a method of a value whose type is a type parameter also binds it.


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
    console.log(rest);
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


//// [staticMethodsGeneric.js]
// Reading a method of a value whose type is a type parameter also binds it.
const read = (v) => __convert_1(__bind_1(v, "toUpperCase"));
const destructure = (v) => {
    const { toUpperCase } = __convert_2(v);
    return toUpperCase();
};
const parameter = (p_1) => {
    const { toUpperCase } = __convert_3(p_1);
    return toUpperCase();
};
console.log(read("abc")(), destructure("abc"), parameter("abc"));
const nested = (v) => {
    const { name: { toUpperCase }, ...rest } = __convert_4(v);
    console.log(rest);
    return toUpperCase() + v.name.toUpperCase();
};
console.log(nested({ name: "abc", age: 3n }));
const part = (v) => {
    const { part: { toUpperCase } } = __convert_6(v);
    return toUpperCase();
};
console.log(part({ part: "abc" }));
const loop = (v) => {
    for (const { toUpperCase } of __convert_8(v))
        console.log(toUpperCase());
};
loop(["abc", "def"]);
const byKey = (key) => "abc"[key]();
console.log(byKey("toUpperCase"));
const readByKey = (key) => __bind_1("abc", key);
console.log(readByKey("toUpperCase")());
const length = (key) => BigInt("abc"[key]);
console.log(length("length"));
function __bind_1(v, name) {
    const f = v?.[name];
    return f === void 0 || Object.hasOwn(v, name) ? f : f.bind(v);
}
function __convert_1(f) {
    return () => f();
}
function __convert_2(v) {
    return { toUpperCase: __bind_1(v, "toUpperCase") };
}
function __convert_3(v) {
    return { toUpperCase: __bind_1(v, "toUpperCase") };
}
function __convert_4(v) {
    return { ...v, name: __convert_5(v.name) };
}
function __convert_5(v) {
    return { toUpperCase: __bind_1(v, "toUpperCase") };
}
function __convert_6(v) {
    return { part: __convert_7(v.part) };
}
function __convert_7(v) {
    return { toUpperCase: __bind_1(v, "toUpperCase") };
}
function __convert_8(v) {
    return v.map(__convert_9);
}
function __convert_9(v) {
    return { toUpperCase: __bind_1(v, "toUpperCase") };
}
export {};
