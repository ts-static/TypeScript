//// [tests/cases/static/staticInheritedPatternsErrors.ts] ////

//// [staticInheritedPatternsErrors.ts]
// A pattern that needs a value both as it is and for a property that can be missing isn't supported.

type Optional = { in: { constructor?: string; }; };
const r: Optional = { in: {} };
const { in: whole, in: { constructor } } = r;
const { in: { constructor: { toString: x } = { x: "" } }, in: { constructor: c3 }, in: { ...c4 } }: { in: { constructor?: { x: string; toString?: string; }; }; } = { in: {} };
const { in: {}, in: again, in: { constructor: c2 } } = r;

// Nothing is known about the value, not even whether it can be copied.
const computed = <T, K extends keyof T>(v: T, k: K): T[K] => {
    const { [k]: value } = v;
    return value;
};

export {};


//// [staticInheritedPatternsErrors.js]
// A pattern that needs a value both as it is and for a property that can be missing isn't supported.
const r = { in: {} };
const { in: whole, in: { constructor } } = r;
const { in: { constructor: { toString: x } = __convert_1({ x: "" }) }, in: { constructor: c3 }, in: { ...c4 } } = { in: {} };
const { in: {}, in: again, in: { constructor: c2 } } = r;
// Nothing is known about the value, not even whether it can be copied.
const computed = (v, k) => {
    const { [k]: value } = v;
    return value;
};
function __convert_1(v) {
    return { __proto__: null };
}
export {};
