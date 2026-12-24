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
    console.log(match(rest, ({ a }: { a: string }) => a, ({ b }: { b: string }) => b, others => "others"));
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
