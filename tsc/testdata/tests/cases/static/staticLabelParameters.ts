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
