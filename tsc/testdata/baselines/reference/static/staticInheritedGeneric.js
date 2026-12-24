//// [tests/cases/static/staticInheritedGeneric.ts] ////

//// [staticInheritedGeneric.ts]
// Generic functions also give `undefined` for a property that is missing.

type Dictionary = { [key: string]: string; };

const read = <T extends Dictionary>(v: T): string | undefined => v["constructor"];
const readByKey = <T extends Dictionary>(v: T, k: string): string | undefined => v[k];
console.log(read({}), read({ constructor: "c" }), readByKey({}, "toString"), readByKey({ toString: "s" }, "toString"));

const optional = <T extends { constructor?: string; }>(v: T): string | undefined => v.constructor;
console.log(optional({}), optional({ constructor: "c" }));

const byKey = <T, K extends keyof T>(v: T, k: K): T[K] => v[k];
console.log(byKey<{ constructor?: string; }, "constructor">({}, "constructor"), byKey({ constructor: "c" }, "constructor"));
console.log(byKey(["a", "b"], 1.0));

const pattern = <T extends { a?: string; constructor?: string; }>(v: T): string | undefined => {
    const { constructor, ...rest } = v;
    console.log(rest);
    return constructor;
};
console.log(pattern({ a: "a" }), pattern({ constructor: "c", b: "b" }));
const parameter = <T extends { constructor?: string; }>({ constructor = "default" }: T): string => constructor;
console.log(parameter({}), parameter({ constructor: "c" }));
const computed = <T extends Dictionary>(v: T, k: string): string | undefined => {
    const { [k]: value } = v;
    return value;
};
console.log(computed({}, "constructor"), computed({ constructor: "c" }, "constructor"));
const loop = <T extends { toString?: string; }>(vs: T[]): void => {
    for (const { toString } of vs) console.log(toString);
};
loop([{}, { toString: "s" }]);

export {};


//// [staticInheritedGeneric.js]
// Generic functions also give `undefined` for a property that is missing.
const read = (v) => __get_1(v, "constructor");
const readByKey = (v, k) => __get_1(v, k);
console.log(read({}), read({ constructor: "c" }), readByKey({}, "toString"), readByKey({ toString: "s" }, "toString"));
const optional = (v) => __get_1(v, "constructor");
console.log(optional({}), optional({ constructor: "c" }));
const byKey = (v, k) => __get_1(v, k);
console.log(byKey({}, "constructor"), byKey({ constructor: "c" }, "constructor"));
console.log(byKey(["a", "b"], 1.0));
const pattern = (v) => {
    const { constructor, ...rest } = __convert_1(v);
    console.log(rest);
    return constructor;
};
console.log(pattern({ a: "a" }), pattern({ constructor: "c", b: "b" }));
const parameter = (p_1) => {
    const { constructor = "default" } = __convert_2(p_1);
    return constructor;
};
console.log(parameter({}), parameter({ constructor: "c" }));
const computed = (v, k) => {
    const { [k]: value } = __convert_3(v);
    return value;
};
console.log(computed({}, "constructor"), computed({ constructor: "c" }, "constructor"));
const loop = (vs) => {
    for (const { toString } of __convert_4(vs))
        console.log(toString);
};
loop([{}, { toString: "s" }]);
function __get_1(v, name) {
    const p = v?.[name];
    return p === void 0 || Object.hasOwn(v, name) || Object.getPrototypeOf(v) !== Object.prototype ? p : void 0;
}
function __convert_1(v) {
    return { __proto__: null, ...v, ...(Object.hasOwn(v, "a") && { a: v.a }), ...(Object.hasOwn(v, "constructor") && { constructor: v.constructor }) };
}
function __convert_2(v) {
    return { __proto__: null, ...(Object.hasOwn(v, "constructor") && { constructor: v.constructor }) };
}
function __convert_3(v) {
    return { __proto__: null, ...v };
}
function __convert_4(v) {
    return v.map(__convert_5);
}
function __convert_5(v) {
    return { __proto__: null, ...(Object.hasOwn(v, "toString") && { toString: v.toString }) };
}
export {};
