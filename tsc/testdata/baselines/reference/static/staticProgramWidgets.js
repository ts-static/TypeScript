//// [tests/cases/static/staticProgramWidgets.ts] ////

//// [staticProgramWidgets.ts]
// Hard without `any` or `unknown`: a list of widgets, each with a state of another type. A widget doesn't show its state.
// It only accepts functions that work for every type of state.

interface Parts<S> {
    state: S;
    draw: (state: S) => string;
    click: (state: S) => S;
}
interface Widget {
    use: <R>(f: <S>(parts: Parts<S>) => R) => R;
}

const widget = <S>(parts: Parts<S>): Widget => ({ use: f => f(parts) });
const click = (w: Widget): Widget => w.use(({ state, draw, click }) => widget({ state: click(state), draw, click }));
const draw = (w: Widget): string => w.use(({ state, draw }) => draw(state));

const widgets: Widget[] = [
    widget<bigint>({ state: 0, draw: n => `clicked ${n} times`, click: n => n + 1 }),
    widget<boolean>({ state: false, draw: on => on ? "[x]" : "[ ]", click: on => !on }),
    widget<string[]>({ state: [], draw: lines => `(${lines.join("")})`, click: lines => [...lines, "*"] }),
];
const show = (widgets: Widget[]): string => widgets.map(draw).join(" ");
console.log(show(widgets));
console.log(show(widgets.map(click)));
console.log(show(widgets.map(click).map(click)));


//// [staticProgramWidgets.js]
// Hard without `any` or `unknown`: a list of widgets, each with a state of another type. A widget doesn't show its state.
// It only accepts functions that work for every type of state.
const widget = (parts) => ({ use: f => f(parts) });
const click = (w) => w.use(({ state, draw, click }) => widget({ state: click(state), draw, click }));
const draw = (w) => w.use(({ state, draw }) => draw(state));
const widgets = [
    widget({ state: 0n, draw: n => `clicked ${n} times`, click: n => n + 1n }),
    widget({ state: false, draw: on => on ? "[x]" : "[ ]", click: on => !on }),
    widget({ state: [], draw: lines => `(${lines.join("")})`, click: lines => [...lines, "*"] }),
];
const show = (widgets) => widgets.map(draw).join(" ");
console.log(show(widgets));
console.log(show(widgets.map(click)));
console.log(show(widgets.map(click).map(click)));
export {};
