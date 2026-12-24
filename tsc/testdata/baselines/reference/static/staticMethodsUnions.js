//// [tests/cases/static/staticMethodsUnions.ts] ////

//// [staticMethodsUnions.ts]
// A function that is stored in a record isn't a method. It isn't bound, and keeps its label.


export {};

type Same = string | { toUpperCase: () => string; };
const readSame = (v: Same): () => string => v.toUpperCase;
const callSame = (v: Same): string => v.toUpperCase();
const destructureSame = ({ toUpperCase }: Same): string => toUpperCase();
const record = { toUpperCase: () => "record" };
console.log(readSame("abc")(), readSame(record)());
console.log(callSame("abc"), callSame(record));
console.log(destructureSame("abc"), destructureSame(record));

// The type of the result is a union of functions, which need labels.
type Other = string | { toUpperCase: () => bigint; };
const show = (f: (() => string) | (() => bigint)): string =>
    match(f, (f: () => string) => "string " + f(), (f: () => bigint) => "bigint " + `${f() + 1}`);
const readOther = (v: Other): string => show(v.toUpperCase);
const callOther = (v: Other): string | bigint => v.toUpperCase();
const destructureOther = ({ toUpperCase }: Other): string => show(toUpperCase);
const other = { toUpperCase: () => 3 };
console.log(readOther("abc"), readOther(other));
console.log(callOther("abc"), callOther(other));
console.log(destructureOther("abc"), destructureOther(other));

// The function in the record has a label of its own.
type Labelled = string | { toUpperCase: (() => bigint) | (() => string); };
const readLabelled = (v: Labelled): string => show(v.toUpperCase);
const destructureLabelled = ({ toUpperCase }: Labelled): string => show(toUpperCase);
console.log(readLabelled("abc"), readLabelled({ toUpperCase: () => 3 }), readLabelled({ toUpperCase: () => "x" }));
console.log(destructureLabelled("abc"), destructureLabelled({ toUpperCase: () => 3 }), destructureLabelled({ toUpperCase: () => "x" }));

// Each function gets only the properties that it declares.
type Taking = string | { toUpperCase: (p?: { x: bigint; }) => string; };
const callTaking = (v: Taking): string => v.toUpperCase();
console.log(callTaking("abc"), callTaking({ toUpperCase: p => p === undefined ? "none" : "some" }));


//// [staticMethodsUnions.js]
// A function that is stored in a record isn't a method. It isn't bound, and keeps its label.
const readSame = (v) => __bind_1(v, "toUpperCase");
const callSame = (v) => v.toUpperCase();
const destructureSame = (p_1) => {
    const { toUpperCase } = __convert_1(p_1);
    return toUpperCase();
};
const record = { toUpperCase: () => "record" };
console.log(readSame("abc")(), readSame(record)());
console.log(callSame("abc"), callSame(record));
console.log(destructureSame("abc"), destructureSame(record));
const show = (f) => f.label === 0 ? ((f) => "string " + f())(f) : ((f) => "bigint " + `${f() + 1n}`)(f);
const readOther = (v) => show(__bind_1(__convert_3(v), "toUpperCase"));
const callOther = (v) => __convert_6(v).toUpperCase();
const destructureOther = (p_2) => {
    const { toUpperCase } = __convert_9(p_2);
    return show(toUpperCase);
};
const other = { toUpperCase: () => 3n };
console.log(readOther("abc"), readOther(other));
console.log(callOther("abc"), callOther(other));
console.log(destructureOther("abc"), destructureOther(other));
const readLabelled = (v) => show(__bind_1(__convert_12(v), "toUpperCase"));
const destructureLabelled = (p_3) => {
    const { toUpperCase } = __convert_16(p_3);
    return show(toUpperCase);
};
console.log(readLabelled("abc"), readLabelled(__convert_19({ toUpperCase: () => 3n })), readLabelled(__convert_20({ toUpperCase: () => "x" })));
console.log(destructureLabelled("abc"), destructureLabelled(__convert_21({ toUpperCase: () => 3n })), destructureLabelled(__convert_22({ toUpperCase: () => "x" })));
const callTaking = (v) => __convert_26(__bind_1(__convert_23(v), "toUpperCase"))();
console.log(callTaking("abc"), callTaking({ toUpperCase: p => p === undefined ? "none" : "some" }));
function __bind_1(v, name) {
    const f = v?.[name];
    return f === void 0 || Object.hasOwn(v, name) ? f : f.bind(v);
}
function __convert_1(v) {
    return typeof v === "string" ? __convert_2(v) : v;
}
function __convert_2(v) {
    return { toUpperCase: __bind_1(v, "toUpperCase") };
}
function __convert_3(v) {
    return typeof v === "string" ? __convert_5(v) : __convert_4(v);
}
function __convert_4(v) {
    return { toUpperCase: __label_1(v.toUpperCase, 1) };
}
function __label_1(f, label) {
    const original = f.original ?? f;
    return Object.defineProperties((...a) => original(...a), { label: { value: label }, original: { value: original } });
}
function __convert_5(v) {
    return { toUpperCase: __label_1(__bind_1(v, "toUpperCase"), 0) };
}
function __convert_6(v) {
    return typeof v === "string" ? __convert_8(v) : __convert_7(v);
}
function __convert_7(v) {
    return { toUpperCase: __label_1(v.toUpperCase, 1) };
}
function __convert_8(v) {
    return { toUpperCase: __label_1(__bind_1(v, "toUpperCase"), 0) };
}
function __convert_9(v) {
    return typeof v === "string" ? __convert_11(v) : __convert_10(v);
}
function __convert_10(v) {
    return { toUpperCase: __label_1(v.toUpperCase, 1) };
}
function __convert_11(v) {
    return { toUpperCase: __label_1(__bind_1(v, "toUpperCase"), 0) };
}
function __convert_12(v) {
    return typeof v === "string" ? __convert_15(v) : __convert_13(v);
}
function __convert_13(v) {
    return { toUpperCase: __convert_14(v.toUpperCase) };
}
function __convert_14(v) {
    return v.label === 0 ? __label_1(v, 1) : __label_1(v, 0);
}
function __convert_15(v) {
    return { toUpperCase: __label_1(__bind_1(v, "toUpperCase"), 0) };
}
function __convert_16(v) {
    return typeof v === "string" ? __convert_18(v) : __convert_17(v);
}
function __convert_17(v) {
    return { toUpperCase: __convert_14(v.toUpperCase) };
}
function __convert_18(v) {
    return { toUpperCase: __label_1(__bind_1(v, "toUpperCase"), 0) };
}
function __convert_19(v) {
    return { toUpperCase: __label_1(v.toUpperCase, 0) };
}
function __convert_20(v) {
    return { toUpperCase: __label_1(v.toUpperCase, 1) };
}
function __convert_21(v) {
    return { toUpperCase: __label_1(v.toUpperCase, 0) };
}
function __convert_22(v) {
    return { toUpperCase: __label_1(v.toUpperCase, 1) };
}
function __convert_23(v) {
    return typeof v === "string" ? __convert_25(v) : __convert_24(v);
}
function __convert_24(v) {
    return { toUpperCase: __label_1(v.toUpperCase, 1) };
}
function __convert_25(v) {
    return { toUpperCase: __label_1(__bind_1(v, "toUpperCase"), 0) };
}
function __convert_26(v) {
    return v.label === 0 ? v : __convert_27(v);
}
function __convert_27(f) {
    return () => f();
}
export {};
