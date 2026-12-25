// Conditions, and the operands of `!`, `&&` and `||`, are `boolean`.
const yes = (name: string): boolean => { console.log("asked", name); return true; };
const no = (name: string): boolean => { console.log("asked", name); return false; };

// The right operand is skipped if the left one decides the result.
console.log(yes("a") && yes("b"), yes("a") && no("b"), no("a") && yes("skipped"));
console.log(yes("a") || yes("skipped"), no("a") || yes("b"), no("a") || no("b"));
console.log(!yes("a"), !no("a"), !(no("a") || yes("b")) || yes("c"));

// `if` and `?:`
const word = (b: boolean): string => {
    if (b) return "true";
    return "false";
};
console.log(word(true), word(false), true ? "yes" : "no", (2 > 1) ? "larger" : "not larger");

// Comparisons narrow in both operands.
const isLong = (s: string | undefined): boolean => s !== undefined && s.length > 3;
const isShort = (s: string | undefined): boolean => s === undefined || s.length <= 3;
const longer = (a: string | undefined, b: string | undefined): string => {
    if (a === undefined || b === undefined) return "missing";
    return a.length > b.length ? a : b;
};
const both = (a: string | undefined, b: string | undefined): string => !(a !== undefined && b !== undefined) ? "missing" : a + b;
console.log(isLong(undefined), isLong("abc"), isLong("abcd"), isShort(undefined), isShort("abc"), isShort("abcd"));
console.log(longer("abc", "ab"), longer("abc", undefined), both("a", "b"), both(undefined, "b"));

// A property that is a `boolean` tells members apart.
type Result = { ok: true; value: string } | { ok: false; reason: string };
const unwrap = (r: Result): string => r.ok ? r.value : r.reason;
const isEmpty = (r: Result): boolean => r.ok && r.value === "";
const hasReason = (r: Result): boolean => !r.ok && r.reason !== "";
console.log(unwrap({ ok: true, value: "v" }), unwrap({ ok: false, reason: "r" }));
console.log(isEmpty({ ok: true, value: "" }), isEmpty({ ok: false, reason: "" }), hasReason({ ok: false, reason: "r" }));

// Literal types, type parameters, generic calls, `match` and `??`.
const always: true = true;
const literal = (t: true, f: false): (string | boolean)[] => [t ? "t" : "f", f ? "t" : "f", !t, !f, t && f, t || f];
const generic = <T extends boolean>(t: T, b: boolean): (string | boolean)[] => [t ? "t" : "f", !t, t && b, b && t, t || b, b || t];
const same = <T>(v: T): T => v;
const isText = (v: string | bigint): bigint => match(v, (s: string) => true, rest => false) ? 1 : 2;
const orFalse = (v?: boolean): bigint => v ?? false ? 1 : 2;
console.log(always && word(always) === "true", literal(true, false));
console.log(generic(true, false), generic(false, true), generic<false>(false, false));
console.log(same(true) && !same(false), isText("s"), isText(1), orFalse(), orFalse(true));

// With literals on both sides, the result keeps its type.
const and: false = same<true>(true) && same<false>(false);
const andGeneric = <T extends boolean>(t: T, u: true): boolean => t && u;
const orGeneric = <T extends boolean, U extends boolean>(t: T, u: U): T | U => t || u;
console.log(and, andGeneric(false, true), andGeneric(true, true), orGeneric(false, true), orGeneric<false, false>(false, false));

// Predicates of the library.
console.log([1, 2, 3].filter(n => n > 1 && !(n > 2)));
