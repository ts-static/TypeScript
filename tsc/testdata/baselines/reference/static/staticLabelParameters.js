//// [tests/cases/static/staticLabelParameters.ts] ////

//// [staticLabelParameters.ts]
// Functions with labels as arguments and results. Labels don't change the parameters of a function.

type X = { x: double };
type Y = { y: string };
type Show = (v: X) => X;
type ShowY = (v: Y) => X;
type S = Show | ShowY;
const o = { x: 1.0, y: "s" };
const show = (v: X): X => { console.log(v); return v; };
const showY = (v: Y): X => { console.log(v); return { x: 2.0 }; };

const between = (a: double, h: S, b: double) => { h(o); console.log(a, b); };
between(1.0, show, 2.0);

// Optional parameters and defaults.
const optional = (h?: S, b?: double) => { h?.(o); console.log(b); };
optional();
optional(undefined, 1.0);
optional(show, 2.0);
const maybe = (b: boolean): S | undefined => {
    if (b) {
        return show;
    }
};
optional(maybe(true), 3.0);
optional(maybe(false), 4.0);
const withDefault = (h: S = show, b = "b") => { h(o); console.log(b); };
withDefault();
withDefault(undefined, "c");
withDefault(maybe(false));
withDefault(showY);

// Rest parameters.
const rest = (a: double, ...hs: S[]) => {
    for (const h of hs) {
        h(o);
    }
    console.log(a);
};
rest(1.0);
rest(2.0, show, showY);
rest(3.0, ...[showY, show], showY);
const swapRest: (a: double, ...hs: (ShowY | Show)[]) => void = rest;
swapRest(4.0, showY, show);

// Destructured parameters.
const destructured = ({ h, n }: { h: S; n: double }, b: double) => { h(o); console.log(n, b); };
destructured({ h: show, n: 5.0 }, 1.0);
const nested = ({ a: [h, i], ...others }: { a: [S, S]; h: S; n: double }) => { h(o); i(o); others.h(o); };
nested({ a: [show, showY], h: show, n: 1.0 });
const defaults = ({ h = show }: { h?: S }) => h(o);
defaults({});
defaults({ h: showY });

// Fewer parameters need no wrapper, and others get the right arguments.
const fewer: (h: S, b: double) => void = (h: S) => { h(o); };
fewer(show, 1.0);
const single: (h: Show, b: double) => void = (h: S, b: double) => { h(o); console.log(b); };
single(show, 6.0);
const contextual: (h: S, b: double) => X = h => h(o);
contextual(show, 1.0);

// A function that returns a function with a label.
const returns = (h: S) => () => h;
returns(show)()(o);
const toSingle: () => S = () => show;
toSingle()(o);
const list: (() => S)[] = [toSingle, returns(showY)];
for (const h of list) {
    h()(o);
}

// Conditions.
const either = (a: S | undefined, b: S) => (a ?? b)(o);
either(undefined, show);
either(show, showY);
const defined = (a: S | undefined, b: S) => (a !== undefined ? a : b)(o);
defined(maybe(false), show);
const when = (a: boolean, b: S) => {
    const h = a ? b : undefined;
    if (h !== undefined) {
        h(o);
    }
};
when(true, show);
when(false, show);
for (const h of [show satisfies S, showY]) h(o);
({ h: show satisfies S }).h(o);

export {};


//// [staticLabelParameters.js]
// Functions with labels as arguments and results. Labels don't change the parameters of a function.
const o = { x: 1.0, y: "s" };
const show = (v) => { console.log(v); return v; };
const showY = (v) => { console.log(v); return { x: 2.0 }; };
const between = (a, h, b) => { __convert_1(h)(o); console.log(a, b); };
between(1.0, __label_1(show, 0), 2.0);
// Optional parameters and defaults.
const optional = (h, b) => { __convert_6(h)?.(o); console.log(b); };
optional();
optional(undefined, 1.0);
optional(__label_1(show, 0), 2.0);
const maybe = (b) => {
    if (b) {
        return __label_1(show, 0);
    }
};
optional(maybe(true), 3.0);
optional(maybe(false), 4.0);
const withDefault = (h = __label_1(show, 0), b = "b") => { __convert_1(h)(o); console.log(b); };
withDefault();
withDefault(undefined, "c");
withDefault(maybe(false));
withDefault(__label_1(showY, 1));
// Rest parameters.
const rest = (a, ...hs) => {
    for (const h of hs) {
        __convert_1(h)(o);
    }
    console.log(a);
};
rest(1.0);
rest(2.0, __label_1(show, 0), __label_1(showY, 1));
rest(3.0, ...__convert_9([showY, show]), __label_1(showY, 1));
const swapRest = __convert_10(rest);
swapRest(4.0, __label_1(showY, 0), __label_1(show, 1));
// Destructured parameters.
const destructured = ({ h, n }, b) => { __convert_1(h)(o); console.log(n, b); };
destructured(__convert_12({ h: show, n: 5.0 }), 1.0);
const nested = ({ a: [h, i], ...others }) => { __convert_1(h)(o); __convert_1(i)(o); __convert_1(others.h)(o); };
nested(__convert_13({ a: [show, showY], h: show, n: 1.0 }));
const defaults = ({ h = __label_1(show, 0) }) => __convert_1(h)(o);
defaults({});
defaults(__convert_15({ h: showY }));
// Fewer parameters need no wrapper, and others get the right arguments.
const fewer = (h) => { __convert_1(h)(o); };
fewer(__label_1(show, 0), 1.0);
const single = __convert_16((h, b) => { __convert_1(h)(o); console.log(b); });
single(show, 6.0);
const contextual = h => __convert_1(h)(o);
contextual(__label_1(show, 0), 1.0);
// A function that returns a function with a label.
const returns = (h) => () => h;
__convert_1(returns(__label_1(show, 0))())(o);
const toSingle = __convert_17(() => show);
__convert_1(toSingle())(o);
const list = [toSingle, returns(__label_1(showY, 1))];
for (const h of list) {
    __convert_1(h())(o);
}
// Conditions.
const either = (a, b) => __convert_1((a ?? b))(o);
either(undefined, __label_1(show, 0));
either(__label_1(show, 0), __label_1(showY, 1));
const defined = (a, b) => __convert_1((a !== undefined ? a : b))(o);
defined(maybe(false), __label_1(show, 0));
const when = (a, b) => {
    const h = a ? b : undefined;
    if (h !== undefined) {
        __convert_18(h)(o);
    }
};
when(true, __label_1(show, 0));
when(false, __label_1(show, 0));
for (const h of [__label_1(show, 0), __label_1(showY, 1)])
    __convert_21(h)(o);
({ h: show }).h(__convert_24(o));
function __convert_1(v) {
    return v.label === 0 ? __convert_4(v) : __convert_2(v);
}
function __convert_2(f) {
    return a1 => f(__convert_3(a1));
}
function __convert_3(v) {
    return { y: v.y };
}
function __convert_4(f) {
    return a1 => f(__convert_5(a1));
}
function __convert_5(v) {
    return { x: v.x };
}
function __label_1(f, label) {
    const original = f.original ?? f;
    return Object.defineProperties((...a) => original(...a), { label: { value: label }, original: { value: original } });
}
function __convert_6(v) {
    return v === void 0 ? v : v.label === 0 ? __convert_8(v) : __convert_7(v);
}
function __convert_7(f) {
    return a1 => f(__convert_3(a1));
}
function __convert_8(f) {
    return a1 => f(__convert_5(a1));
}
function __convert_9(v) {
    return v.map((e, i) => i === 0 ? __label_1(e, 1) : i === 1 ? __label_1(e, 0) : e);
}
function __convert_10(f) {
    return (a1, ...r) => f(a1, ...r.map(__convert_11));
}
function __convert_11(v) {
    return v.label === 0 ? __label_1(v, 1) : __label_1(v, 0);
}
function __convert_12(v) {
    return { h: __label_1(v.h, 0), n: v.n };
}
function __convert_13(v) {
    return { a: __convert_14(v.a), h: __label_1(v.h, 0), n: v.n };
}
function __convert_14(v) {
    return v.map((e, i) => i === 0 ? __label_1(e, 0) : i === 1 ? __label_1(e, 1) : e);
}
function __convert_15(v) {
    return { h: __label_1(v.h, 1) };
}
function __convert_16(f) {
    return (a1, a2) => f(__label_1(a1, 0), a2);
}
function __convert_17(f) {
    return () => __label_1(f(), 0);
}
function __convert_18(v) {
    return v.label === 0 ? __convert_20(v) : __convert_19(v);
}
function __convert_19(f) {
    return a1 => f(__convert_3(a1));
}
function __convert_20(f) {
    return a1 => f(__convert_5(a1));
}
function __convert_21(v) {
    return v.label === 0 ? __convert_23(v) : __convert_22(v);
}
function __convert_22(f) {
    return a1 => f(__convert_3(a1));
}
function __convert_23(f) {
    return a1 => f(__convert_5(a1));
}
function __convert_24(v) {
    return { x: v.x };
}
export {};
