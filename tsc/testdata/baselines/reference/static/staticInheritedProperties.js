//// [tests/cases/static/staticInheritedProperties.ts] ////

//// [staticInheritedProperties.ts]
// A property that is missing is `undefined`, also if JavaScript objects inherit one with this name.

type Dictionary = { [key: string]: string; };

const d: Dictionary = { a: "1" };
const own: Dictionary = { constructor: "2", ["__proto__"]: "3" };

// Accesses
const read = (v: Dictionary, k: string): string | undefined => v[k];
console.log(d["constructor"], d.toString, d["__proto__"], d.hasOwnProperty);
console.log(read(d, "constructor"), read(d, "__proto__"), read(d, "a"));
console.log(own["constructor"], own.constructor, own["__proto__"], read(own, "constructor"), read(own, "__proto__"));

type Optional = { toString?: () => string; valueOf?: { constructor?: string; }; };
const r: Optional = {};
const s: Optional = { toString: () => "s", valueOf: {} };
console.log(r.toString, r.valueOf, r.toString?.(), r.valueOf?.constructor);
console.log(s.toString?.(), s.valueOf?.constructor);

// These can't be missing, and stay as they are.
const required = (v: { constructor: string; name?: string; }): string => v.constructor + (v.name ?? "");
console.log(required({ constructor: "c" }));
const either = (v: { constructor: string; }, k: "constructor"): string => v[k];
console.log(either({ constructor: "c" }, "constructor"));
const byName = (v: { a: string; constructor?: string; }, k: "a" | "constructor"): string | undefined => v[k];
console.log(byName({ a: "a" }, "a"), byName({ a: "a" }, "constructor"));
const byNumber = (v: { [key: double]: string; }, k: double): string | undefined => v[k];
console.log(byNumber({ "1": "one" }, 1.0), byNumber({ "1": "one" }, 2.0));

// Optional chains
const key = (k: string): string => {
    console.log("key", k);
    return k;
};
const chain = (v: Dictionary | undefined, k: string): string | undefined => v?.[key(k)];
console.log(chain(undefined, "constructor"), chain(d, "constructor"), chain(d, "a"));
type Nested = { [key: string]: { [key: string]: Dictionary; }; };
const nested = (v: Nested | undefined): string | undefined => v?.["constructor"]?.["toString"]?.["valueOf"];
console.log(nested(undefined), nested({}), nested({ constructor: {} }), nested({ constructor: { toString: { valueOf: "v" } } }));
const restarted = (v: { p?: { constructor?: { name: string; }; }; }): string | undefined => v.p?.constructor?.name;
console.log(restarted({}), restarted({ p: {} }), restarted({ p: { constructor: { name: "n" } } }));

// Object literals
const __proto__ = "p";
const named: { __proto__: string; } = { __proto__: "p" };
const quoted: Dictionary = { "__proto__": "p", b: "b" };
const shorthand: Dictionary = { __proto__ };
console.log(named.__proto__, quoted["__proto__"], shorthand["__proto__"], { ...quoted }["__proto__"]);
const converted: { __proto__: { x: string; }; } = (() => {
    const wide = { __proto__: { x: "x", y: "y" }, z: "z" };
    return wide;
})();
console.log(converted.__proto__);
const objects = { __proto__: { inherited: "i" } };
console.log(objects.__proto__.inherited);

export {};


//// [staticInheritedProperties.js]
// A property that is missing is `undefined`, also if JavaScript objects inherit one with this name.
const d = { a: "1" };
const own = { constructor: "2", ["__proto__"]: "3" };
// Accesses
const read = (v, k) => __get_1(v, k);
console.log(__get_1(d, "constructor"), __get_1(d, "toString"), __get_1(d, "__proto__"), __get_1(d, "hasOwnProperty"));
console.log(read(d, "constructor"), read(d, "__proto__"), read(d, "a"));
console.log(__get_1(own, "constructor"), __get_1(own, "constructor"), __get_1(own, "__proto__"), read(own, "constructor"), read(own, "__proto__"));
const r = {};
const s = { toString: () => "s", valueOf: {} };
console.log(__get_1(r, "toString"), __get_1(r, "valueOf"), __get_1(r, "toString")?.(), __get_1(__get_1(r, "valueOf"), "constructor"));
console.log(__get_1(s, "toString")?.(), __get_1(__get_1(s, "valueOf"), "constructor"));
// These can't be missing, and stay as they are.
const required = (v) => v.constructor + (v.name ?? "");
console.log(required({ constructor: "c" }));
const either = (v, k) => v[k];
console.log(either({ constructor: "c" }, "constructor"));
const byName = (v, k) => __get_1(v, k);
console.log(byName({ a: "a" }, "a"), byName({ a: "a" }, "constructor"));
const byNumber = (v, k) => v[k];
console.log(byNumber({ "1": "one" }, 1.0), byNumber({ "1": "one" }, 2.0));
// Optional chains
const key = (k) => {
    console.log("key", k);
    return k;
};
const chain = (v, k) => (v_1 => v_1 == null ? void 0 : __get_1(v_1, key(k)))(v);
console.log(chain(undefined, "constructor"), chain(d, "constructor"), chain(d, "a"));
const nested = (v) => __get_1(__get_1(__get_1(v, "constructor"), "toString"), "valueOf");
console.log(nested(undefined), nested({}), nested({ constructor: {} }), nested({ constructor: { toString: { valueOf: "v" } } }));
const restarted = (v) => __get_1(v.p, "constructor")?.name;
console.log(restarted({}), restarted({ p: {} }), restarted({ p: { constructor: { name: "n" } } }));
// Object literals
const __proto__ = "p";
const named = { ["__proto__"]: "p" };
const quoted = { ["__proto__"]: "p", b: "b" };
const shorthand = { __proto__ };
console.log(named.__proto__, __get_1(quoted, "__proto__"), __get_1(shorthand, "__proto__"), __get_1({ ...quoted }, "__proto__"));
const converted = __convert_1((() => {
    const wide = { ["__proto__"]: { x: "x", y: "y" }, z: "z" };
    return wide;
})());
console.log(converted.__proto__);
const objects = { ["__proto__"]: { inherited: "i" } };
console.log(objects.__proto__.inherited);
function __get_1(v, name) {
    const p = v?.[name];
    return p === void 0 || Object.hasOwn(v, name) || Object.getPrototypeOf(v) !== Object.prototype ? p : void 0;
}
function __convert_1(v) {
    return { ["__proto__"]: __convert_2(__get_1(v, "__proto__")) };
}
function __convert_2(v) {
    return { x: v.x };
}
export {};
