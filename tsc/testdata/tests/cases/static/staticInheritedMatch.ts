// `match` and conversions don't mistake an inherited property for one of the value.

type Dictionary = { [key: string]: string; };

const parsed = JSON.parse('{ "a": "1", "__proto__": "p" }');
match(
    parsed,
    (v: Dictionary) => {
        const { constructor, a, __proto__: p, ...rest } = v;
        console.log(v["constructor"], v["toString"], v["__proto__"], constructor, a, p, rest);
    },
    v => console.log("other"),
);
match(
    JSON.parse("{}"),
    (v: { constructor: Json; }) => console.log("constructor", v.constructor),
    (v: { __proto__: Json; }) => console.log("__proto__"),
    v => console.log("other"),
);

// Handlers with a pattern
match(d(), ({ constructor }) => console.log(constructor));
function d(): Dictionary { return {}; }

type A = { constructor: string; } | { b: string; };
const byProperty = (v: A): string => match(v, (v: { constructor: string; }) => v.constructor, ({ b }) => b);
console.log(byProperty({ constructor: "c" }), byProperty({ b: "b" }));

type B = { toString?: () => string; } | { toString: string; };
const byContents = (v: B): string => match(v, (v: { toString: string; }) => v.toString, v => v.toString?.() ?? "missing");
console.log(byContents({}), byContents({ toString: "s" }), byContents({ toString: () => "f" }));

type C = { constructor?: { x: bigint; }; y: string; } | { constructor: { z: string; }; };
const byPart = (v: C): string => match(v, (v: { constructor: { z: string; }; }) => v.constructor.z, v => v.y);
console.log(byPart({ y: "y" }), byPart({ constructor: { z: "z" } }), byPart({ constructor: { x: 1 }, y: "y" }));

// A missing property doesn't fit `undefined`.
const undefinedPart = (v: { [key: string]: string | bigint; }): string => match(v, (v: { constructor: "b" | undefined; }) => {
    console.log(v);
    return v.constructor ?? "missing";
}, v => "other");
console.log(undefinedPart({}), undefinedPart({ constructor: "b" }), undefinedPart({ constructor: 1 }));
const optionalPart = (v: { [key: string]: string | bigint; }): string => match(v, (v: { constructor?: "b"; }) => v.constructor ?? "missing", v => "other");
console.log(optionalPart({}), optionalPart({ constructor: "b" }), optionalPart({ constructor: 1 }));

// Conversions
const convert = (v: { a: string; constructor?: string; b: bigint; }): { a: string; constructor?: string; } => v;
console.log(convert({ a: "a", b: 1 }), convert({ a: "a", constructor: "c", b: 1 }));
const choose = (v: { valueOf?: { p: string; q: string; } | null; z: string; }): { valueOf: { p: string; }; z: string; } | { valueOf?: null; } => v;
console.log(choose({ z: "z" }), choose({ valueOf: null, z: "z" }), choose({ valueOf: { p: "p", q: "q" }, z: "z" }));
const prototype = (v: { __proto__?: { x: string; y: string; }; z: string; }): { __proto__?: { x: string; }; } => v;
console.log(prototype({ z: "z" }), prototype({ __proto__: { x: "x", y: "y" }, z: "z" }).__proto__);

export {};
