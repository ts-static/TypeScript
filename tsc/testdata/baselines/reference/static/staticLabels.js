//// [tests/cases/static/staticLabels.ts] ////

//// [staticLabels.ts]
// A function gets a label when it enters a union in which only its type tells two members apart.

interface X { x: double; }
interface Y { y: string; }
type F = () => string;
type G = () => double;
type FG = F | G;
const o = { x: 1.0, y: "s" };
const f: F = () => "s";
const g: G = () => 1.5;

// Conversions that depend on the member.
const drop = (v: { x: 1.0; f: F } | { x: 1.0; f: G }): { x: 1.0; f: G } | { x: 1.0 } => v;
console.log(drop({ x: 1.0, f }), drop({ x: 1.0, f: g }));
const toVoid = (v: FG): F | (() => void) => v;
const run = (v: F | (() => void)) => v();
console.log(run(toVoid(f)), run(toVoid(g)));

// Calls pass exactly the properties that the called function declares.
type Show = (v: X) => X;
type ShowY = (v: Y) => X;
const call = (h: Show | ShowY) => h(o);
const show = (v: X): X => { console.log(v); return v; };
const showY = (v: Y): X => { console.log(v); return { x: 2.0 }; };
call(show);
call(showY);
const callMaybe = (h: Show | ShowY | undefined) => h?.(o);
callMaybe(show);
callMaybe(undefined);

// Variables.
const pick = (b: boolean): Show | ShowY => b ? show : showY;
const inVariable = (b: boolean) => {
    const h = pick(b);
    const unused = pick(b);
    const i = h;
    return i(o);
};
inVariable(true);
inVariable(false);
pick(true)(o);

// Reordering.
const swap = (h: Show | ShowY): ShowY | Show => h;
const swapBack = (h: ShowY | Show): Show | ShowY => h;
swap(show)(o);
swapBack(swap(show))(o);
const swapResult: (b: boolean) => ShowY | Show = pick;
swapResult(true)(o);
const swapParameter: (h: ShowY | Show) => X = call;
swapParameter(show);
const swapInside = (v: { h: Show | ShowY; list: (Show | ShowY)[] }): { h: ShowY | Show; list: (ShowY | Show)[] } => v;
const inside = swapInside({ h: show, list: [showY, show] });
inside.h(o);
for (const h of inside.list) {
    h(o);
}

// Properties and elements.
interface Tool { h: Show | ShowY; next?: Tool; }
const tool: Tool = { h: show, next: { h: showY } };
tool.h(o);
tool.next?.h(o);
if (tool.next !== undefined) {
    tool.next.h(o);
}
const { h: h1, next } = tool;
h1(o);
if (next) {
    const { h } = next;
    h(o);
}
const more = { ...tool, h: showY satisfies Show | ShowY, extra: 1.0 };
more.h(o);
const list: (Show | ShowY)[] = [show, showY];
const longer = [showY, ...list, pick(true)];
for (const h of longer) {
    h(o);
}
const first = longer[0];
if (first) {
    first(o);
}

// Contents show the label.
type Tagged = { k: "a"; h: Show } | { k: "b"; h: ShowY };
const tagged = (v: Tagged) => v.h(o);
tagged({ k: "a", h: show });
tagged({ k: "b", h: showY });
const taggedKey = (v: Tagged, k: "h") => v[k](o);
taggedKey({ k: "a", h: show }, "h");
const taggedParameter = ({ k, h }: Tagged) => h(o);
taggedParameter({ k: "a", h: show });
const taggedTuple = (v: ["a", Show] | ["b", ShowY]) => {
    const [k, h] = v;
    h(o);
    if (k === "a") {
        h(o);
    }
};
taggedTuple(["a", show]);
taggedTuple(["b", showY]);
const taggedList = (v: Tagged[]) => {
    for (const { h } of v) {
        h(o);
    }
};
taggedList([{ k: "a", h: show }, { k: "b", h: showY }]);

export {};


//// [staticLabels.js]
// A function gets a label when it enters a union in which only its type tells two members apart.
const o = { x: 1.0, y: "s" };
const f = () => "s";
const g = () => 1.5;
// Conversions that depend on the member.
const drop = (v) => __convert_1(v);
console.log(drop(__convert_3({ x: 1.0, f })), drop(__convert_4({ x: 1.0, f: g })));
const toVoid = (v) => __convert_5(v);
const run = (v) => v();
console.log(run(toVoid(__label_1(f, 0))), run(toVoid(__label_1(g, 1))));
const call = (h) => __convert_7(h)(o);
const show = (v) => { console.log(v); return v; };
const showY = (v) => { console.log(v); return { x: 2.0 }; };
call(__label_1(show, 0));
call(__label_1(showY, 1));
const callMaybe = (h) => __convert_12(h)?.(o);
callMaybe(__label_1(show, 0));
callMaybe(undefined);
// Variables.
const pick = (b) => b ? __label_1(show, 0) : __label_1(showY, 1);
const inVariable = (b) => {
    const h = pick(b);
    const unused = pick(b);
    const i = h;
    return __convert_7(i)(o);
};
inVariable(true);
inVariable(false);
__convert_7(pick(true))(o);
// Reordering.
const swap = (h) => __convert_15(h);
const swapBack = (h) => __convert_16(h);
__convert_17(swap(__label_1(show, 0)))(o);
__convert_7(swapBack(swap(__label_1(show, 0))))(o);
const swapResult = __convert_22(pick);
__convert_17(swapResult(true))(o);
const swapParameter = __convert_23(call);
swapParameter(__label_1(show, 1));
const swapInside = (v) => __convert_24(v);
const inside = swapInside(__convert_26({ h: show, list: [__label_1(showY, 0), __label_1(show, 1)] }));
__convert_17(inside.h)(o);
for (const h of inside.list) {
    __convert_17(h)(o);
}
const tool = __convert_29({ h: show, next: { h: showY } });
__convert_7(tool.h)(o);
__convert_31(tool.next?.h)?.(o);
if (tool.next !== undefined) {
    __convert_7(tool.next.h)(o);
}
const { h: h1, next } = tool;
__convert_7(h1)(o);
if (next) {
    const { h } = next;
    __convert_7(h)(o);
}
const more = { ...tool, h: showY, extra: 1.0 };
more.h(__convert_34(o));
const list = [__label_1(show, 0), __label_1(showY, 1)];
const longer = [__label_1(showY, 0), ...__convert_35(list), __convert_36(pick(true))];
for (const h of longer) {
    __convert_37(h)(o);
}
const first = longer[0];
if (first) {
    __convert_40(first)(o);
}
const tagged = (v) => __convert_7(__convert_43(v).h)(o);
tagged({ k: "a", h: show });
tagged({ k: "b", h: showY });
const taggedKey = (v, k) => __convert_7(__convert_46(v)[k])(o);
taggedKey({ k: "a", h: show }, "h");
const taggedParameter = (p_1) => {
    const { k, h } = __convert_49(p_1);
    return __convert_7(h)(o);
};
taggedParameter({ k: "a", h: show });
const taggedTuple = (v) => {
    const [k, h] = __convert_52(v);
    __convert_7(h)(o);
    if (k === "a") {
        h(__convert_55(o));
    }
};
taggedTuple(["a", show]);
taggedTuple(["b", showY]);
const taggedList = (v) => {
    for (const { h } of __convert_56(v)) {
        __convert_7(h)(o);
    }
};
taggedList([{ k: "a", h: show }, { k: "b", h: showY }]);
function __convert_1(v) {
    return v.f?.label === 0 ? __convert_2(v) : v;
}
function __convert_2(v) {
    return { x: v.x };
}
function __convert_3(v) {
    return { x: v.x, f: __label_1(v.f, 0) };
}
function __label_1(f, label) {
    const original = f.original ?? f;
    return Object.defineProperties((...a) => original(...a), { label: { value: label }, original: { value: original } });
}
function __convert_4(v) {
    return { x: v.x, f: __label_1(v.f, 1) };
}
function __convert_5(v) {
    return v.label === 0 ? v : __convert_6(v);
}
function __convert_6(f) {
    return Object.defineProperty(() => { f(); }, "label", { value: 1 });
}
function __convert_7(v) {
    return v.label === 0 ? __convert_10(v) : __convert_8(v);
}
function __convert_8(f) {
    return a1 => f(__convert_9(a1));
}
function __convert_9(v) {
    return { y: v.y };
}
function __convert_10(f) {
    return a1 => f(__convert_11(a1));
}
function __convert_11(v) {
    return { x: v.x };
}
function __convert_12(v) {
    return v === void 0 ? v : v.label === 0 ? __convert_14(v) : __convert_13(v);
}
function __convert_13(f) {
    return a1 => f(__convert_9(a1));
}
function __convert_14(f) {
    return a1 => f(__convert_11(a1));
}
function __convert_15(v) {
    return v.label === 0 ? __label_1(v, 1) : __label_1(v, 0);
}
function __convert_16(v) {
    return v.label === 0 ? __label_1(v, 1) : __label_1(v, 0);
}
function __convert_17(v) {
    return v.label === 0 ? __convert_20(v) : __convert_18(v);
}
function __convert_18(f) {
    return a1 => f(__convert_19(a1));
}
function __convert_19(v) {
    return { x: v.x };
}
function __convert_20(f) {
    return a1 => f(__convert_21(a1));
}
function __convert_21(v) {
    return { y: v.y };
}
function __convert_22(f) {
    return a1 => __convert_15(f(a1));
}
function __convert_23(f) {
    return a1 => f(__convert_16(a1));
}
function __convert_24(v) {
    return { h: __convert_15(v.h), list: __convert_25(v.list) };
}
function __convert_25(v) {
    return v.map(__convert_15);
}
function __convert_26(v) {
    return { h: __label_1(v.h, 0), list: __convert_27(v.list) };
}
function __convert_27(v) {
    return v.map(__convert_28);
}
function __convert_28(v) {
    return v.label === 0 ? __label_1(v, 1) : __label_1(v, 0);
}
function __convert_29(v) {
    return { h: __label_1(v.h, 0), next: __convert_30(v.next) };
}
function __convert_30(v) {
    return { h: __label_1(v.h, 1) };
}
function __convert_31(v) {
    return v === void 0 ? v : v.label === 0 ? __convert_33(v) : __convert_32(v);
}
function __convert_32(f) {
    return a1 => f(__convert_9(a1));
}
function __convert_33(f) {
    return a1 => f(__convert_11(a1));
}
function __convert_34(v) {
    return { y: v.y };
}
function __convert_35(v) {
    return v.map(__convert_36);
}
function __convert_36(v) {
    return v.label === 0 ? __label_1(v, 1) : __label_1(v, 0);
}
function __convert_37(v) {
    return v.label === 0 ? __convert_39(v) : __convert_38(v);
}
function __convert_38(f) {
    return a1 => f(__convert_19(a1));
}
function __convert_39(f) {
    return a1 => f(__convert_21(a1));
}
function __convert_40(v) {
    return v.label === 0 ? __convert_42(v) : __convert_41(v);
}
function __convert_41(f) {
    return a1 => f(__convert_19(a1));
}
function __convert_42(f) {
    return a1 => f(__convert_21(a1));
}
function __convert_43(v) {
    return v.k === "a" ? __convert_45(v) : __convert_44(v);
}
function __convert_44(v) {
    return { h: __label_1(v.h, 1) };
}
function __convert_45(v) {
    return { h: __label_1(v.h, 0) };
}
function __convert_46(v) {
    return v.k === "a" ? __convert_48(v) : __convert_47(v);
}
function __convert_47(v) {
    return { h: __label_1(v.h, 1) };
}
function __convert_48(v) {
    return { h: __label_1(v.h, 0) };
}
function __convert_49(v) {
    return v.k === "a" ? __convert_51(v) : __convert_50(v);
}
function __convert_50(v) {
    return { k: v.k, h: __label_1(v.h, 1) };
}
function __convert_51(v) {
    return { k: v.k, h: __label_1(v.h, 0) };
}
function __convert_52(v) {
    return v["0"] === "a" ? __convert_54(v) : __convert_53(v);
}
function __convert_53(v) {
    return v.map((e, i) => i === 1 ? __label_1(e, 1) : e);
}
function __convert_54(v) {
    return v.map((e, i) => i === 1 ? __label_1(e, 0) : e);
}
function __convert_55(v) {
    return { x: v.x };
}
function __convert_56(v) {
    return v.map(__convert_57);
}
function __convert_57(v) {
    return v.k === "a" ? __convert_59(v) : __convert_58(v);
}
function __convert_58(v) {
    return { h: __label_1(v.h, 1) };
}
function __convert_59(v) {
    return { h: __label_1(v.h, 0) };
}
export {};
