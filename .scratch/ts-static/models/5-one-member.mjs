// Every value of a union belongs to exactly one member: the first one that the type of the source converts to.
// A union in which a later member converts to an earlier one is an error, so such members are left out here.
// Usage: node 5-one-member.mjs [cases] [first case] [split] [weak], or node 5-one-member.mjs examples
// split: starts with a record and converts it to unions of its parts, so more values fit several members.
// weak: reports only members that no value at all can reach. Then members can lose a part of their own values.
let seed = 1;
const rnd = n => (seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff, (seed >> 8) % n);
const keyC = new WeakMap(), canon = t => t.k === "un" ? { k: "un", m: t.m.map(canon).sort((a, b) => JSON.stringify(a) < JSON.stringify(b) ? -1 : 1) } : t.k === "rec" ? { k: "rec", f: Object.fromEntries(Object.keys(t.f).sort().map(p => [p, { o: t.f[p].o, t: canon(t.f[p].t) }])) } : t.k === "arr" ? { k: "arr", e: canon(t.e) } : t.k === "fn" ? { k: "fn", p: canon(t.p), r: canon(t.r) } : t;
const key = t => keyC.get(t) ?? (keyC.set(t, JSON.stringify(canon(t))), keyC.get(t));
const never = { k: "un", m: [] }, mem = t => t.k === "un" ? t.m : [t];
const un = ts => {
    const u = new Map();
    for (const t of ts.flatMap(mem)) if (!u.has(key(t))) u.set(key(t), t);
    const a = [...u.values()];
    return a.length === 1 ? a[0] : { k: "un", m: a };
};
const le = (a, b) => mem(a).every(x => mem(b).some(y => leP(x, y)));
function leP(a, b) {
    if (b.k === "base") return a.k === "base" ? a.b === b.b : a.k === "lit" && typeof a.v === b.b;
    if (a.k !== b.k) return false;
    if (a.k === "lit") return a.v === b.v;
    if (a.k === "arr") return le(a.e, b.e);
    if (a.k === "fn") return le(b.p, a.p) && le(a.r, b.r);
    return Object.entries(b.f).every(([p, d]) => {
        const s = a.f[p];
        return s ? (d.o || !s.o) && le(s.t, d.t) : d.o;
    });
}
const ORD = t => JSON.stringify(t);
const memo = new Map(),
    once = (n, a, b, f) => {
        const k = n + ORD(a) + ">" + ORD(b);
        if (!memo.has(k)) {
            if (memo.size > 2e5) memo.clear();
            const r = f();
            memo.set(k, r);
            return r;
        }
        return memo.get(k);
    };
// The type of the result of converting plain p to plain q, or null if something inside is ambiguous.
const strip1 = (p, q) => once("s", p, q, () => {
    if (q.k === "lit" || q.k === "base") return p;
    if (q.k === "fn") return key(p) === key(q) || strip(q.p, p.p) && strip(p.r, q.r) ? q : null;
    if (q.k === "arr") {
        const e = strip(p.e, q.e);
        return e && { k: "arr", e };
    }
    const f = {};
    for (const n in q.f) {
        if (p.f[n]) {
            const t = strip(p.f[n].t, q.f[n].t);
            if (!t) return null;
            f[n] = { o: p.f[n].o, t };
        }
    }
    return { k: "rec", f };
});
// The first compatible member. MODE weak: only members that no value at all can reach are errors.
const best = (p, T) => once("b" + ORD(T), p, T, () => mem(T).find(q => leP(p, q)) ?? null);
const WEAK = process.argv.includes("weak"), prim = t => t.k === "lit" || t.k === "base";
// Every S that converts to b also converts to a
const covers = (a, b) => a.k !== "rec" || b.k !== "rec" ? leP(b, a) : leP(b, a) && Object.keys(a.f).every(p => b.f[p]);
const bad = (earlier, later) => !(prim(earlier) && prim(later)) && (WEAK ? covers(earlier, later) : leP(later, earlier));
// Leaves out members that would be reported in a written union, at every depth.
const valid = t => {
    if (t.k === "arr") return { k: "arr", e: valid(t.e) };
    if (t.k === "fn") return { k: "fn", p: valid(t.p), r: valid(t.r) };
    if (t.k === "rec") return { k: "rec", f: Object.fromEntries(Object.entries(t.f).map(([p, d]) => [p, { o: d.o, t: valid(d.t) }])) };
    if (t.k !== "un") return t;
    const o = [];
    for (const m of t.m.map(valid)) {
        st.members++;
        if (o.some(e => key(e) === key(m))) continue;
        if (o.some(e => bad(e, m))) {
            st.reported++;
            continue;
        }
        o.push(m);
    }
    return un(o);
};
// The values that belong to both types
const meet = (a, b) => un(mem(a).flatMap(x => mem(b).flatMap(y => mem(meet1(x, y)))));
function meet1(a, b) {
    if (a.k === "base" && b.k === "base") return a.b === b.b ? a : never;
    if (a.k === "base") return b.k === "lit" && typeof b.v === a.b ? b : never;
    if (b.k === "base") return meet1(b, a);
    if (a.k !== b.k) return never;
    if (a.k === "lit") return a.v === b.v ? a : never;
    if (a.k === "fn") return key(a) === key(b) ? a : never;
    if (a.k === "arr") return { k: "arr", e: meet(a.e, b.e) };
    const f = {};
    for (const p of new Set([...Object.keys(a.f), ...Object.keys(b.f)])) {
        const x = a.f[p], y = b.f[p], t = x && y ? meet(x.t, y.t) : never, o = (!x || x.o) && (!y || y.o);
        if (mem(t).length) f[p] = { o, t };
        else if (!o) return never;
    }
    return { k: "rec", f };
}
const strip = (S, T) => once("t", S, T, () => {
    const ms = mem(S), qs = ms.map(p => best(p, T));
    if (qs.some(q => !q)) return null;
    return un(ms.map((p, i) => strip1(p, qs[i])));
});
// Values: literal | { r: { p: value } } | { a: [value] } | { ty, call }
const has = (u, t) => t.k === "lit" ? u === t.v : t.k === "base" ? typeof u === t.b : t.k === "fn" ? !!u.ty && key(u.ty) === key(t) : t.k === "arr" ? !!u.a && u.a.every(x => hasU(x, t.e)) : !!u.r && Object.keys(u.r).every(p => t.f[p] && hasU(u.r[p], t.f[p].t)) && Object.entries(t.f).every(([p, d]) => d.o || p in u.r);
const hasU = (u, T) => mem(T).some(m => has(u, m));
const show = u => typeof u !== "object" ? JSON.stringify(u) : u.r ? "{" + Object.keys(u.r).sort().map(p => p + ":" + show(u.r[p])) + "}" : u.a ? "[" + u.a.map(show) + "]" : "fn " + key(u.ty) + u.id;
function conv(u, S, T) {
    const rs = mem(S).filter(p => has(u, p)).map(p => conv1(u, p, best(p, T)));
    if (!rs.length) throw Error("value outside its type");
    if (rs.some(r => show(r) !== show(rs[0]))) st.overlap++;
    return rs[0];
}
const conv1 = (u, p, q) => q.k === "lit" || q.k === "base" ? u : q.k === "arr" ? { a: u.a.map(x => conv(x, p.e, q.e)) } : q.k === "fn" ? key(p) === key(q) ? u : { ty: q, id: u.id, call: x => conv(u.call(conv(x, q.p, p.p)), p.r, q.r) } : { r: Object.fromEntries(Object.keys(u.r).filter(n => q.f[n]).map(n => [n, conv(u.r[n], p.f[n].t, q.f[n].t)])) };
let calls = 0, checks = 0;
const leaf = () => [{ k: "lit", v: 1 }, { k: "lit", v: 2 }, { k: "lit", v: "s" }, { k: "base", b: "number" }][rnd(4)];
const gen = d => {
    const r = rnd(d > 0 ? 11 : 4);
    return r < 4 ? leaf() : r < 8 ? rec(d - 1) : r < 9 ? { k: "arr", e: genU(d - 1) } : { k: "fn", p: genU(d - 1), r: genU(d - 1) };
};
const rec = d => {
    const f = {};
    for (const p of "xyz") if (rnd(2)) f[p] = { o: !rnd(3), t: genU(d) };
    return { k: "rec", f };
};
const genU = d => un(Array.from({ length: 1 + rnd(3) }, () => gen(d)));
function mk(T) {
    const t = mem(T)[rnd(mem(T).length)];
    if (t.k === "lit") return t.v;
    if (t.k === "base") return 1 + rnd(3);
    if (t.k === "arr") return { a: Array.from({ length: rnd(3) }, () => mk(t.e)) };
    if (t.k === "rec") return { r: Object.fromEntries(Object.entries(t.f).filter(([, d]) => !d.o || rnd(2)).map(([p, d]) => [p, mk(d.t)])) };
    const id = rnd(1e6);
    return {
        ty: t,
        id,
        call: x => {
            calls++;
            if (!hasU(x, t.p)) throw Error("argument");
            const k = seed;
            seed = id;
            const r = mk(t.r);
            seed = k;
            return r;
        },
    };
}
const mut = (t, up) =>
    un(
        mem(t).flatMap(m => {
            if (m.k === "lit" || m.k === "base") return up && !rnd(3) ? [m, gen(0)] : [m];
            if (m.k === "arr") return [{ k: "arr", e: mut(m.e, up) }];
            if (m.k === "fn") {
                const n = { k: "fn", p: mut(m.p, !up), r: mut(m.r, up) };
                return rnd(2) ? [n] : [m, n];
            }
            const one = () => {
                const f = { ...m.f }, p = "xyz"[rnd(3)];
                if (f[p]) {
                    if (up && rnd(2)) delete f[p];
                    else f[p] = { o: f[p].o || up && !rnd(2), t: mut(f[p].t, up) };
                }
                else f[p] = { o: up, t: rnd(2) ? genU(1) : leaf() };
                return { k: "rec", f };
            };
            return rnd(2) ? [one()] : [one(), one()];
        }),
    );
function check(u, T, d = 2) {
    if (!hasU(u, T)) throw Error("false type");
    if (u.r) { for (const p in u.r) for (const m of mem(T)) if (has(u, m)) check(u.r[p], m.f[p].t, d); }
    if (u.ty && d) {
        checks++;
        const b = calls;
        const r = u.call(mk(u.ty.p));
        if (calls !== b + 1) throw Error("calls");
        check(r, u.ty.r, d - 1);
    }
}
const st = { conversions: 0, destructured: 0, narrowed: 0, overlap: 0, members: 0, reported: 0, wholeChecks: 0, notWhole: 0, appended: 0 };
// After `const { x, y } = v`, a test on y must be allowed to narrow x.
function destructure(u, T) {
    const ms = mem(T);
    if (!u.r || !ms.every(m => m.k === "rec")) return;
    const lit = x => typeof x === "object" ? {} : x;
    for (const y of "xyz") {
        if (ms.every(m => m.f[y])) {
            for (const c of [1, 2, "s", undefined]) {
                for (const x of "xyz") {
                    if (x !== y && ms.every(m => m.f[x])) {
                        const eq = lit(u.r[y]) === c;
                        const rest = ms.filter(m => {
                            const d = m.f[y];
                            return eq ? c === undefined ? d.o : mem(d.t).some(n => n.k === "lit" ? n.v === c : n.k === "base" && n.b === typeof c) : c === undefined || d.o || mem(d.t).some(n => n.k !== "lit" || n.v !== c);
                        });
                        st.destructured++;
                        if (rest.length < ms.length) st.narrowed++;
                        if (!rest.some(m => has(u, m))) throw Error("live member removed");
                        if (x in u.r ? !hasU(u.r[x], un(rest.filter(m => m.f[x]).map(m => m.f[x].t))) : !rest.some(m => m.f[x].o)) throw Error("destructured variable has a false type");
                    }
                }
            }
        }
    }
}
if (process.argv[2] === "examples") {
    const L = v => ({ k: "lit", v }), N = { k: "base", b: "number" }, S = { k: "base", b: "string" }, R = f => ({ k: "rec", f: Object.fromEntries(Object.entries(f).map(([p, t]) => p.endsWith("?") ? [p.slice(0, -1), { o: true, t }] : [p, { o: false, t }])) }), F = (p, r) => ({ k: "fn", p, r });
    const ty = t => t.k === "un" ? t.m.map(m => m.k === "fn" ? "(" + ty(m) + ")" : ty(m)).join(" | ") || "never" : t.k === "lit" ? JSON.stringify(t.v) : t.k === "base" ? t.b : t.k === "arr" ? "(" + ty(t.e) + ")[]" : t.k === "fn" ? "(v: " + ty(t.p) + ") => " + ty(t.r) : "{" + Object.entries(t.f).map(([p, d]) => p + (d.o ? "?" : "") + ": " + ty(d.t)).join("; ") + "}";
    for (const [s, t] of [[R({ x: N, y: N, z: N }), un([R({ x: N }), R({ y: N })])], [R({ x: N, y: N }), un([R({ x: N, y: N }), R({ x: N })])], [{ k: "arr", e: never }, un([{ k: "arr", e: S }, { k: "arr", e: N }])], [R({ x: N }), un([R({ "x": N, "y?": S }), R({ "x": N, "z?": S })])], [R({ x: N, y: S }), un([R({ "x": N, "y?": S }), R({ x: N })])], [R({ x: N, y: N, z: N }), un([R({ "x": N, "y?": N }), R({ "x": N, "z?": N })])], [un([R({ x: N }), R({ y: N })]), un([R({ "x": N, "y?": S }), R({ "y": N, "x?": S })])], [un([R({ "a": N, "b?": N }), R({ "a?": N, "b": N })]), un([R({ a: N }), R({ b: N })])], [F(N, L("a")), un([F(N, S), F(N, un([L("a"), L("b")]))])], [F(un([R({ x: N }), R({ y: N })]), N), F(R({ x: N, y: N }), N)], [F(N, R({ x: N })), un([F(N, R({ x: N })), F(N, R({ "x": N, "y?": S }))])]]) {
        const r = strip(s, t);
        console.log(ty(s), "  =>  ", ty(t), "  gives  " + ty(r));
    }
    process.exit();
}
const SPLIT = process.argv.includes("split"), N = +process.argv[2] || 25000, FROM = +process.argv[3] || 0;
for (let i = FROM; i < FROM + N; i++) {
    seed = i * 7919 + 13;
    let t = valid(SPLIT ? { k: "rec", f: Object.fromEntries([..."xyz"].map(p => [p, { o: !rnd(3), t: genU(1) }])) } : genU(2)), n;
    try {
        let u = mk(t);
        check(u, t);
        destructure(u, t);
        for (let k = 0; k < 6; k++) {
            const p = mem(t)[0], T = valid(mut(p, true));
            if (!le(p, T)) continue;
            const extra = mem(valid(rnd(2) ? mut(p, true) : gen(1))), T2 = valid(un([...mem(T), ...extra]));
            st.appended++;
            if (key(best(p, T2)) !== key(best(p, T))) throw Error("appending a member changed the result");
            for (const m of mem(T2)) {
                st.wholeChecks++;
                if (key(strip1(m, best(m, T2))) !== key(m)) {
                    st.notWhole++;
                    if (!WEAK) throw Error("a member does not keep its own values");
                }
            }
        }
        for (let s = 0; s < 4; s++) {
            n = valid(
                SPLIT && !s && rnd(4) ? un([
                    ...[..."xyz"].slice(rnd(3)).map(p => {
                        const f = { ...t.f };
                        delete f[p];
                        return { k: "rec", f };
                    }),
                    ...(rnd(2) ? [t] : []),
                ]) : mut(t, true),
            );
            if (!le(t, n)) continue;
            u = conv(u, t, n);
            t = n;
            st.conversions++;
            check(u, t);
            destructure(u, t);
        }
    }
    catch (e) {
        console.log("COUNTEREXAMPLE", e.message, i, "\n ", key(t).slice(0, 600), "\n ", n && key(n).slice(0, 600));
        process.exit(1);
    }
}
console.log(JSON.stringify(st), "calls", checks);
