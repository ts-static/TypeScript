// Matching by fit with labelled function views (current type) and content-based data. Functions are called.
// Usage: node 4-match-functions.mjs [all | largest | mixed | creation] [cases] [first case]
// all: keep every view. largest: keep only the largest function views. mixed: largest data views, every function view.
// Missing properties and undefined ones are the same to a match; every match is repeated on a copy without undefined properties.
// creation: select by the type a function was created with; expected to fail.
import { inspect } from "node:util";
const MODE = process.argv[2] ?? "all";
let seed = 1;
const rnd = n => (seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff, (seed >> 8) % n);
const key = t => JSON.stringify(t), mem = t => t.k === "un" ? t.m : [t];
const un = ts => {
    const m = new Map(ts.flatMap(mem).map(t => [key(t), t]));
    const a = [...m.values()];
    return a.length === 1 ? a[0] : { k: "un", m: a };
};
const le = (a, b) => mem(a).every(x => mem(b).some(y => leP(x, y)));
function leP(a, b) {
    if (a.k !== b.k) return false;
    if (a.k === "lit") return a.v === b.v;
    if (a.k === "fn") return le(b.p, a.p) && le(a.r, b.r);
    return Object.entries(b.f).every(([p, d]) => {
        const s = a.f[p];
        return s ? (d.o || !s.o) && le(s.t, d.t) : d.o;
    });
}
// value = array of views; view = {k:lit,v} | {k:rec,f} | {k:fn,id,ty,born,call}
const isU = u => u.k === "lit" && u.v === undefined, hasU = t => mem(t).some(isU);
const strip = u => u.k !== "rec" ? u : { k: "rec", f: Object.fromEntries(Object.entries(u.f).filter(([, w]) => !w.every(isU)).map(([p, w]) => [p, w.map(strip)])) };
const fits = (u, q) => {
    if (u.k !== q.k) return false;
    if (q.k === "lit") return u.v === q.v;
    if (q.k === "fn") return leP(MODE === "creation" ? u.born : u.ty, q);
    return Object.entries(q.f).every(([p, d]) => p in u.f ? u.f[p].every(w => d.o && isU(w) || mem(d.t).some(m => fits(w, m))) : d.o || hasU(d.t));
};
const same = (a, b) =>
    a.k === b.k && (a.k === "lit" ? a.v === b.v : a.k === "fn" ? a.id === b.id && key(a.ty) === key(b.ty)
        : Object.keys(a.f).length === Object.keys(b.f).length && Object.keys(a.f).every(p => b.f[p] && a.f[p].length === b.f[p].length && a.f[p].every(x => b.f[p].some(y => same(x, y)))));
// a has no information that b lacks (data only; functions must be the same view)
const sub = (a, b) => a.k === b.k && (a.k !== "rec" ? same(a, b) : Object.keys(a.f).every(p => b.f[p] && a.f[p].every(x => b.f[p].some(y => sub(x, y)))));
const make = us => {
    const o = [];
    if (MODE === "mixed") {
        for (const u of us) {
            if (o.some(w => sub(u, w))) continue;
            for (let i = o.length; i--;) if (sub(o[i], u)) o.splice(i, 1);
            o.push(u);
        }
        return o;
    }
    for (const u of us) {
        if (o.some(w => same(u, w) || MODE === "largest" && u.k === "fn" && w.k === "fn" && leP(w.ty, u.ty))) continue;
        if (MODE === "largest" && u.k === "fn") { for (let i = o.length; i--;) if (o[i].k === "fn" && leP(u.ty, o[i].ty)) o.splice(i, 1); }
        o.push(u);
    }
    return o;
};
let joins = 0, fnJoins = 0;
// Views of one member are joined into one. undefined counts as missing, so another view's value wins.
function joinAll(us, q) {
    if (us.length < 2) return us;
    joins++;
    if (q.k === "lit") return [us[0]];
    if (q.k === "fn") {
        if (us.some(u => u.id !== us[0].id)) throw Error("different functions");
        fnJoins++;
        return [{ ...us[0], call: x => conv(us.flatMap(u => u.call(x)), q.r) }];
    }
    return [{
        k: "rec",
        f: Object.fromEntries([...new Set(us.flatMap(u => Object.keys(u.f)))].map(p => {
            const all = us.flatMap(u => u.f[p] ?? []), def = all.filter(w => !isU(w));
            const lits = new Set(def.filter(w => w.k === "lit").map(w => w.v)), kinds = new Set(def.map(w => w.k));
            if (lits.size > 1 || kinds.size > 1) throw Error("incoherent");
            return [p, conv(def.length ? def : all, q.f[p].t)];
        })),
    }];
}
const conv = (v, t) => {
    const o = make(mem(t).flatMap(q => joinAll(v.filter(u => fits(u, q)).map(u => cut(u, q)), q)));
    if (!o.length) throw Error("no view");
    return o;
};
function cut(u, q) {
    if (q.k === "lit") return u;
    if (q.k === "fn") return key(u.ty) === key(q) ? u : { ...u, ty: q, call: x => conv(u.call(conv(x, u.ty.p)), q.r) };
    return { k: "rec", f: Object.fromEntries(Object.keys(q.f).filter(p => p in u.f ? !(u.f[p].every(isU) && !hasU(q.f[p].t)) : !q.f[p].o).map(p => [p, p in u.f ? conv(u.f[p], q.f[p].t) : [{ k: "lit", v: undefined }]])) };
}
let calls = 0;
const has = (v, t, d = 2) => v.length > 0 && v.every(u => mem(t).some(m => hasP(u, m, d)));
function hasP(u, t, d) {
    if (u.k !== t.k) return false;
    if (t.k === "lit") return u.v === t.v;
    if (t.k === "rec") return Object.keys(u.f).every(p => t.f[p]) && Object.entries(t.f).every(([p, q]) => p in u.f ? has(u.f[p], q.t, d) : q.o);
    if (key(u.ty) !== key(t)) return false;
    if (!d) return true;
    calls++;
    return has(u.call(mk(t.p)), t.r, d - 1);
}
const gen = d => {
    const r = rnd(d > 0 ? 10 : 4);
    return r < 4 ? { k: "lit", v: [1, 2, "s", undefined][r] } : r < 7 ? rec(d - 1) : { k: "fn", p: genU(d - 1), r: genU(d - 1) };
};
const rec = d => {
    const f = {};
    for (const p of "xy") if (rnd(2)) f[p] = { o: !rnd(3), t: genU(d) };
    return { k: "rec", f };
};
const genU = d => un(Array.from({ length: 1 + rnd(2) }, () => gen(d)));
const mk = t => {
    const m = mem(t)[rnd(mem(t).length)];
    return conv([mkP(m)], t);
};
function mkP(t) {
    if (t.k === "lit") return { k: "lit", v: t.v };
    if (t.k === "rec") return { k: "rec", f: Object.fromEntries(Object.entries(t.f).filter(([, d]) => !d.o || rnd(2)).map(([p, d]) => [p, mk(d.t)])) };
    const s = rnd(1e6), echo = le(t.p, t.r) && rnd(2);
    return {
        k: "fn",
        id: s,
        /* the original is deterministic, so calling it once per view equals calling it once */ ty: t,
        born: t,
        call: x => {
            if (!has(x, t.p, 1)) throw Error("bad argument");
            if (echo) return conv(x, t.r);
            const k = seed;
            seed = s;
            const r = mk(t.r);
            seed = k;
            return r;
        },
    };
}
// widen: a type t such that s ≤ t usually; narrow for parameters
const mut = (t, up) =>
    un(
        mem(t).flatMap(m => {
            if (m.k === "lit") return up && !rnd(3) ? [m, gen(0)] : [m];
            if (m.k === "fn") return rnd(2) ? [{ k: "fn", p: mut(m.p, !up), r: mut(m.r, up) }] : [m, { k: "fn", p: mut(m.p, !up), r: mut(m.r, up) }];
            const f = { ...m.f }, p = "xy"[rnd(2)];
            if (f[p]) {
                if (up && rnd(2)) delete f[p];
                else f[p] = { o: f[p].o || up && !rnd(2), t: mut(f[p].t, up) };
            }
            else f[p] = { o: up, t: genU(0) };
            return [{ k: "rec", f }];
        }),
    );
const st = { conversions: 0, matches: 0, yes: 0, no: 0, multi: 0 };
const fail = (w, i, ...x) => {
    console.log("COUNTEREXAMPLE", w, "case", i, inspect(x, { depth: 14 }));
    process.exit(1);
};
const N = +(process.argv[3] ?? 300000), FROM = +(process.argv[4] ?? 0);
for (let i = FROM; i < FROM + N; i++) {
    seed = i * 7919 + 13;
    let t = genU(2);
    try {
        let v = mk(t);
        if (!has(v, t)) fail("make", i, t, v);
        for (let s = 0; s < 4; s++) {
            const n = mut(t, true);
            if (le(t, n)) {
                v = conv(v, n);
                st.conversions++;
                if (!has(v, n)) fail("conversion", i, t, n, v);
                t = n;
                if (v.length > 1) st.multi++;
            }
            const q = rnd(3) ? mut(mem(t)[rnd(mem(t).length)], !!rnd(2)) : gen(1);
            for (const Q of mem(q)) {
                st.matches++;
                if (v.some(u => fits(u, Q) !== fits(strip(u), Q))) fail("undefined differs from missing", i, t, Q, v);
                const y = v.filter(u => fits(u, Q));
                if (y.length) {
                    st.yes++;
                    const m = conv(y, Q);
                    if (m.length !== 1 || !has(m, Q)) fail("match", i, t, Q, y);
                }
                else {
                    st.no++;
                    const rest = mem(t).filter(p => !leP(p, Q));
                    if (!rest.length || !has(v, un(rest))) fail("else branch", i, t, Q, v);
                }
            }
        }
    }
    catch (e) {
        fail(e.message, i, t);
    }
}
console.log(MODE, st, { calls, joins, fnJoins });
