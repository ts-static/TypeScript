// A read can enter a union in which only functions tell two members apart, and labels then depend on where the value
// comes from. `say` prints "s" for F, and undefined for the other types, whose result is dropped.

type F = () => string;
type G = () => double;
type H = () => boolean;
const f: F = () => "s";
const g: G = () => 1.5;
const h: H = () => true;
const say = (v: F | G | H) => {
    const w: F | (() => void) = v;
    console.log(match(w(), (s: string) => s, (u: undefined) => u));
};

// Contents tell the members apart, so their functions have no labels.
type C = { k: "a"; f: F } | { k: "b"; f: G };
const both = (use: (c: C) => void) => {
    use({ k: "a", f });
    use({ k: "b", f: g });
};
both(c => say(c.f));
both(c => {
    const { k, ...rest } = c;
    say(rest.f);
});
both(c => {
    const replaced = { ...c, k: "c" };
    say(replaced.f);
});
both(c => {
    const inside = { v: c.f, list: [c.f] };
    say(inside.v);
    for (const v of inside.list) say(v);
});
both(c => {
    const { ["f"]: v } = c;
    say(v);
});

// Optional chains.
const chain = (v?: { c?: { k: "a"; o: { f: F } } | { k: "b"; o: { f: G } } }) => {
    const v1 = v?.c?.o.f;
    if (v1 !== undefined) {
        say(v1);
    }
    say(v?.c?.o.f ?? f);
};
chain();
chain({});
chain({ c: { k: "a", o: { f } } });
chain({ c: { k: "b", o: { f: g } } });

// Members that have labels themselves, but with other indices.
type D = { k: "a"; f: F | G } | { k: "b"; f: G | H };
const mixed = (v: D) => {
    say(v.f);
    if (v.k === "b") {
        const w: G | (() => void) = v.f;
        console.log(match(w(), (d: double) => d, (u: undefined) => u));
    }
};
mixed({ k: "a", f });
mixed({ k: "a", f: g });
mixed({ k: "b", f: g });
mixed({ k: "b", f: h });

// Only two of the members are ambiguous.
type E = { x: 1.0; f: F } | { x: 1.0; f: G } | { x: 2.0; f: H };
const some = (v: E) => {
    say(v.f);
    if (v.x === 1.0) {
        const w: G | (() => void) = v.f;
        console.log(match(w(), (d: double) => d, (u: undefined) => u));
    }
};
some({ x: 1.0, f });
some({ x: 1.0, f: g });
some({ x: 2.0, f: h });

// Tuples, arrays and dictionaries.
const pair = (v: [F, G], i: bigint) => {
    for (const w of v) say(w);
    const w = v[i];
    if (w !== undefined) say(w);
    for (const w of [...v]) say(w);
    const [first, ...rest] = v;
    say(first);
    for (const w of rest) say(w);
};
pair([f, g], 1);
const array = (v: F[] | G[]) => {
    const w: F[] | (() => void)[] = v;
    for (const x of w) console.log(match(x(), (s: string) => s, (u: undefined) => u));
    const x = v[0];
    if (x !== undefined) say(x);
    const [y] = v;
    if (y !== undefined) say(y);
};
array([f]);
array([g]);
array([]);
const dictionary = (v: { [key: string]: F } | { [key: string]: G }, k: string) => {
    const w = v[k];
    if (w !== undefined) say(w);
    const x = v.a;
    if (x !== undefined) say(x);
};
dictionary({ a: f }, "a");
dictionary({ a: g }, "a");

// Nested values and recursive types.
type N = { a: { f: F }; b: 1.0 } | { a: { f: G }; b: 1.0 };
const nested = (v: N) => {
    const { a: { f } } = v;
    say(f);
    say(v.a.f);
    const w: { a: { f: F }; b: 1.0 } | { b: 1.0 } = v;
    console.log(match(w, ({ a: { f } }: { a: { f: F } }) => f(), rest => rest));
};
nested({ a: { f }, b: 1.0 });
nested({ a: { f: g }, b: 1.0 });
type R = F | G | R[];
const flat = (v: R) => {
    match(v, (f: F | G) => say(f), list => {
        for (const w of list) flat(w);
    });
};
flat([f, [g, [f]]]);

// Parameters that are patterns. Later parameters can use their variables.
function declared({ f: v }: C) { say(v); }
both(declared);
const object = { method({ f: v }: C) { say(v); } };
both(object.method);
const withDefault = ({ c = { k: "b", f: g } }: { c?: C }) => say(c.f);
withDefault({});
withDefault({ c: { k: "a", f } });
const later = ({ k, f: v }: C = { k: "b", f: g }, { w } = { w: v }, ...more: double[]) => {
    say(v);
    say(w);
    console.log(k, more.length);
};
later();
later({ k: "a", f }, undefined, 1.0, 2.0);
const tuple: (...args: ["a", F] | ["b", G]) => void = (...[k, v]) => {
    say(v);
    console.log(k);
};
tuple("a", f);
tuple("b", g);

export {};
