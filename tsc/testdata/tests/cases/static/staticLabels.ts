// A function gets a label when it enters a union in which only its type tells two members apart.

type X = { x: double };
type Y = { y: string };
type F = () => string;
type G = () => double;
type FG = F | G;
const o = { x: 1.0, y: "s" };
const f: F = () => "s";
const g: G = () => 1.5;

// Conversions that depend on the member.
const drop = (v: { x: 1.0; f: F } | { x: 1.0; f: G }): { x: 1.0; f: G } | { x: 1.0 } => v;
const called = (v: { x: 1.0; f: G } | { x: 1.0 }) => match(v, ({ f }: { x: 1.0; f: G }) => f(), rest => rest);
console.log(called(drop({ x: 1.0, f })), called(drop({ x: 1.0, f: g })));
const toVoid = (v: FG): F | (() => void) => v;
const run = (v: F | (() => void)) => v();
const result = (v: string | void) => match(v, (s: string) => s, (u: undefined) => u);
console.log(result(run(toVoid(f))), result(run(toVoid(g))));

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
type Tool = { h: Show | ShowY; next?: Tool };
const tool: Tool = { h: show, next: { h: showY } };
tool.h(o);
tool.next?.h(o);
if (tool.next !== undefined) {
    tool.next.h(o);
}
const { h: h1, next } = tool;
h1(o);
if (next !== undefined) {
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
if (first !== undefined) {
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
