//// [tests/cases/static/staticLabelReads.ts] ////

//// [staticLabelReads.ts]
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


//// [staticLabelReads.js]
// A read can enter a union in which only functions tell two members apart, and labels then depend on where the value
// comes from. `say` prints "s" for F, and undefined for the other types, whose result is dropped.
const f = () => "s";
const g = () => 1.5;
const h = () => true;
const say = (v) => {
    const w = __convert_1(v);
    console.log((v_1 => typeof v_1 === "string" ? ((s) => s)(v_1) : ((u) => u)(v_1))(w()));
};
const both = (use) => {
    use({ k: "a", f });
    use({ k: "b", f: g });
};
both(c => say(__convert_3(c).f));
both(c => {
    const { k, ...rest } = __convert_6(c);
    say(rest.f);
});
both(c => {
    const replaced = { ...__convert_9(c), k: "c" };
    say(replaced.f);
});
both(c => {
    const inside = { v: __convert_12(c).f, list: [__convert_15(c).f] };
    say(inside.v);
    for (const v of inside.list)
        say(v);
});
both(c => {
    const { ["f"]: v } = __convert_18(c);
    say(v);
});
// Optional chains.
const chain = (v) => {
    const v1 = __convert_21(v?.c)?.o.f;
    if (v1 !== undefined) {
        say(v1);
    }
    say(__convert_26(v?.c)?.o.f ?? __label_1(f, 0));
};
chain();
chain({});
chain({ c: { k: "a", o: { f } } });
chain({ c: { k: "b", o: { f: g } } });
const mixed = (v) => {
    say(__convert_29(v).f);
    if (v.k === "b") {
        const w = __convert_32(v.f);
        console.log((v_2 => typeof v_2 === "number" ? ((d) => d)(v_2) : ((u) => u)(v_2))(w()));
    }
};
mixed(__convert_34({ k: "a", f }));
mixed(__convert_35({ k: "a", f: g }));
mixed(__convert_36({ k: "b", f: g }));
mixed(__convert_37({ k: "b", f: h }));
const some = (v) => {
    say(__convert_38(v).f);
    if (v.x === 1.0) {
        const w = __convert_40(v.f);
        console.log((v_3 => typeof v_3 === "number" ? ((d) => d)(v_3) : ((u) => u)(v_3))(w()));
    }
};
some(__convert_42({ x: 1.0, f }));
some(__convert_43({ x: 1.0, f: g }));
some({ x: 2.0, f: h });
// Tuples, arrays and dictionaries.
const pair = (v, i) => {
    for (const w of __convert_44(v))
        say(w);
    const w = __convert_45(v)[Number(i)];
    if (w !== undefined)
        say(w);
    for (const w of [...__convert_46(v)])
        say(w);
    const [first, ...rest] = v;
    say(__label_1(first, 0));
    for (const w of rest)
        say(__label_1(w, 1));
};
pair([f, g], 1n);
const array = (v) => {
    const w = __convert_47(v);
    for (const x of w)
        console.log((v_4 => typeof v_4 === "string" ? ((s) => s)(v_4) : ((u) => u)(v_4))(x()));
    const x = v[0];
    if (x !== undefined)
        say(x);
    const [y] = v;
    if (y !== undefined)
        say(y);
};
array(__convert_50([f]));
array(__convert_52([g]));
array([]);
const dictionary = (v, k) => {
    const w = __get_1(v, k);
    if (w !== undefined)
        say(w);
    const x = v.a;
    if (x !== undefined)
        say(x);
};
dictionary(__convert_54({ a: f }), "a");
dictionary(__convert_55({ a: g }), "a");
const nested = (v) => {
    const { a: { f } } = v;
    say(f);
    say(v.a.f);
    const w = __convert_56(v);
    console.log(Object.hasOwn(w, "a") ? (({ a: { f } }) => f())(__convert_58(w)) : (rest => rest)(w));
};
nested(__convert_59({ a: { f }, b: 1.0 }));
nested(__convert_61({ a: { f: g }, b: 1.0 }));
const flat = (v) => {
    typeof v === "function" ? ((f) => say(f))(v) : (list => {
        for (const w of list)
            flat(w);
    })(v);
};
flat(__convert_63([f, [g, [f]]]));
// Parameters that are patterns. Later parameters can use their variables.
function declared(p_1) { const { f: v } = __convert_69(p_1); say(v); }
both(declared);
const object = { method(p_2) { const { f: v } = __convert_72(p_2); say(v); } };
both(object.method);
const withDefault = ({ c = { k: "b", f: g } }) => say(__convert_75(c).f);
withDefault({});
withDefault({ c: { k: "a", f } });
const later = (p_3, p_4, ...more) => {
    const { k, f: v } = __convert_78(p_3 === void 0 ? { k: "b", f: g } : p_3);
    const { w } = p_4 === void 0 ? { w: v } : p_4;
    say(v);
    say(w);
    console.log(k, BigInt(more.length));
};
later();
later({ k: "a", f }, undefined, 1.0, 2.0);
const tuple = (...p_5) => {
    const [k, v] = __convert_81(p_5);
    say(v);
    console.log(k);
};
tuple("a", __label_1(f, 0));
tuple("b", __label_1(g, 1));
function __convert_1(v) {
    return v.label === 0 ? v : __convert_2(v);
}
function __convert_2(f) {
    return Object.defineProperty(() => { f(); }, "label", { value: 1 });
}
function __convert_3(v) {
    return v.k === "a" ? __convert_5(v) : __convert_4(v);
}
function __convert_4(v) {
    return { f: __label_1(v.f, 1) };
}
function __label_1(f, label) {
    const original = f.original ?? f;
    return Object.defineProperties((...a) => original(...a), { label: { value: label }, original: { value: original } });
}
function __convert_5(v) {
    return { f: __label_1(v.f, 0) };
}
function __convert_6(v) {
    return v.k === "a" ? __convert_8(v) : __convert_7(v);
}
function __convert_7(v) {
    return { k: v.k, f: __label_1(v.f, 1) };
}
function __convert_8(v) {
    return { k: v.k, f: __label_1(v.f, 0) };
}
function __convert_9(v) {
    return v.k === "a" ? __convert_11(v) : __convert_10(v);
}
function __convert_10(v) {
    return { k: v.k, f: __label_1(v.f, 1) };
}
function __convert_11(v) {
    return { k: v.k, f: __label_1(v.f, 0) };
}
function __convert_12(v) {
    return v.k === "a" ? __convert_14(v) : __convert_13(v);
}
function __convert_13(v) {
    return { f: __label_1(v.f, 1) };
}
function __convert_14(v) {
    return { f: __label_1(v.f, 0) };
}
function __convert_15(v) {
    return v.k === "a" ? __convert_17(v) : __convert_16(v);
}
function __convert_16(v) {
    return { f: __label_1(v.f, 1) };
}
function __convert_17(v) {
    return { f: __label_1(v.f, 0) };
}
function __convert_18(v) {
    return v.k === "a" ? __convert_20(v) : __convert_19(v);
}
function __convert_19(v) {
    return { f: __label_1(v.f, 1) };
}
function __convert_20(v) {
    return { f: __label_1(v.f, 0) };
}
function __convert_21(v) {
    return typeof v === "object" && v.k === "a" ? __convert_24(v) : typeof v === "object" ? __convert_22(v) : v;
}
function __convert_22(v) {
    return { o: __convert_23(v.o) };
}
function __convert_23(v) {
    return { f: __label_1(v.f, 1) };
}
function __convert_24(v) {
    return { o: __convert_25(v.o) };
}
function __convert_25(v) {
    return { f: __label_1(v.f, 0) };
}
function __convert_26(v) {
    return typeof v === "object" && v.k === "a" ? __convert_28(v) : typeof v === "object" ? __convert_27(v) : v;
}
function __convert_27(v) {
    return { o: __convert_23(v.o) };
}
function __convert_28(v) {
    return { o: __convert_25(v.o) };
}
function __convert_29(v) {
    return v.k === "b" ? __convert_30(v) : v;
}
function __convert_30(v) {
    return { f: __convert_31(v.f) };
}
function __convert_31(v) {
    return v.label === 0 ? __label_1(v, 1) : __label_1(v, 2);
}
function __convert_32(v) {
    return v.label === 0 ? v : __convert_33(v);
}
function __convert_33(f) {
    return Object.defineProperty(() => { f(); }, "label", { value: 1 });
}
function __convert_34(v) {
    return { k: v.k, f: __label_1(v.f, 0) };
}
function __convert_35(v) {
    return { k: v.k, f: __label_1(v.f, 1) };
}
function __convert_36(v) {
    return { k: v.k, f: __label_1(v.f, 0) };
}
function __convert_37(v) {
    return { k: v.k, f: __label_1(v.f, 1) };
}
function __convert_38(v) {
    return v.x === 2 ? __convert_39(v) : v;
}
function __convert_39(v) {
    return { f: __label_1(v.f, 2) };
}
function __convert_40(v) {
    return v.label === 0 ? __convert_41(v) : __label_1(v, 0);
}
function __convert_41(f) {
    return Object.defineProperty(() => { f(); }, "label", { value: 1 });
}
function __convert_42(v) {
    return { x: v.x, f: __label_1(v.f, 0) };
}
function __convert_43(v) {
    return { x: v.x, f: __label_1(v.f, 1) };
}
function __convert_44(v) {
    return v.map((e, i) => i === 0 ? __label_1(e, 0) : i === 1 ? __label_1(e, 1) : e);
}
function __convert_45(v) {
    return v.map((e, i) => i === 0 ? __label_1(e, 0) : i === 1 ? __label_1(e, 1) : e);
}
function __convert_46(v) {
    return v.map((e, i) => i === 0 ? __label_1(e, 0) : i === 1 ? __label_1(e, 1) : e);
}
function __convert_47(v) {
    return v.every(e => e?.label === 0) ? v : __convert_48(v);
}
function __convert_48(v) {
    return v.map(__convert_49);
}
function __convert_49(f) {
    return Object.defineProperty(() => { f(); }, "label", { value: 1 });
}
function __convert_50(v) {
    return v.map(__convert_51);
}
function __convert_51(f) {
    return __label_1(f, 0);
}
function __convert_52(v) {
    return v.map(__convert_53);
}
function __convert_53(f) {
    return __label_1(f, 1);
}
function __get_1(v, name) {
    const p = v?.[name];
    return p === void 0 || Object.hasOwn(v, name) || Object.getPrototypeOf(v) !== Object.prototype ? p : void 0;
}
function __convert_54(v) {
    return Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "a" ? __label_1(e, 0) : e]));
}
function __convert_55(v) {
    return Object.fromEntries(Object.entries(v).map(([k, e]) => [k, k === "a" ? __label_1(e, 1) : e]));
}
function __convert_56(v) {
    return v.a?.f?.label === 0 ? v : __convert_57(v);
}
function __convert_57(v) {
    return { b: v.b };
}
function __convert_58(v) {
    return { a: v.a };
}
function __convert_59(v) {
    return { a: __convert_60(v.a), b: v.b };
}
function __convert_60(v) {
    return { f: __label_1(v.f, 0) };
}
function __convert_61(v) {
    return { a: __convert_62(v.a), b: v.b };
}
function __convert_62(v) {
    return { f: __label_1(v.f, 1) };
}
function __convert_63(v) {
    return v.map(__convert_64);
}
function __convert_64(v) {
    return typeof v === "function" ? __label_1(v, 0) : __convert_65(v);
}
function __convert_65(v) {
    return v.map(__convert_66);
}
function __convert_66(v) {
    return typeof v === "function" ? __label_1(v, 1) : __convert_67(v);
}
function __convert_67(v) {
    return v.map(__convert_68);
}
function __convert_68(f) {
    return __label_1(f, 0);
}
function __convert_69(v) {
    return v.k === "a" ? __convert_71(v) : __convert_70(v);
}
function __convert_70(v) {
    return { f: __label_1(v.f, 1) };
}
function __convert_71(v) {
    return { f: __label_1(v.f, 0) };
}
function __convert_72(v) {
    return v.k === "a" ? __convert_74(v) : __convert_73(v);
}
function __convert_73(v) {
    return { f: __label_1(v.f, 1) };
}
function __convert_74(v) {
    return { f: __label_1(v.f, 0) };
}
function __convert_75(v) {
    return v.k === "a" ? __convert_77(v) : __convert_76(v);
}
function __convert_76(v) {
    return { f: __label_1(v.f, 1) };
}
function __convert_77(v) {
    return { f: __label_1(v.f, 0) };
}
function __convert_78(v) {
    return v.k === "a" ? __convert_80(v) : __convert_79(v);
}
function __convert_79(v) {
    return { k: v.k, f: __label_1(v.f, 1) };
}
function __convert_80(v) {
    return { k: v.k, f: __label_1(v.f, 0) };
}
function __convert_81(v) {
    return v["0"] === "a" ? __convert_83(v) : __convert_82(v);
}
function __convert_82(v) {
    return v.map((e, i) => i === 1 ? __label_1(e, 1) : e);
}
function __convert_83(v) {
    return v.map((e, i) => i === 1 ? __label_1(e, 0) : e);
}
export {};
