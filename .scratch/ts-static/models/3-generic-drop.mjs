// Candidate: a value is one ordinary JS object. If it has several maximal views, that object is their join and
// carries them under a hidden symbol. No type information exists at runtime; conversions dispatch on contents.
import { inspect } from "node:util";
const V = Symbol("views");
let seed = 1;
const rnd = n => (seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff, (seed >> 8) % n);
const key = t => JSON.stringify(t), members = t => t.k === "un" ? t.m : [t];
const un = ts => {
    const m = new Map();
    for (const t of ts.flatMap(members)) m.set(key(t), t);
    const a = [...m.values()];
    return a.length === 1 ? a[0] : { k: "un", m: a };
};
const memo = new Map();
const le = (a, b) => {
    const k = key(a) + "<" + key(b);
    let r = memo.get(k);
    if (r === undefined) memo.set(k, r = members(a).every(x => members(b).some(y => leP(x, y))));
    return r;
};
function leP(a, b) {
    if (a.k !== b.k) return false;
    if (a.k === "lit" || a.k === "fn") return a.v === b.v;
    if (a.k === "arr") return le(a.e, b.e);
    return Object.entries(b.f).every(([p, d]) => {
        const s = a.f[p];
        return s ? (d.o || !s.o) && le(s.t, d.t) : d.o;
    });
}
class Fn {
    constructor(v) {
        this.ty = v;
    }
}
const fnPool = [new Fn("f"), new Fn("g")];
class Unknown extends Error {}
const isObj = v => typeof v === "object" && v !== null && !(v instanceof Fn);
const hasFn = t => members(t).some(m => m.k === "fn" || m.k === "arr" && hasFn(m.e) || m.k === "rec" && Object.values(m.f).some(d => hasFn(d.t)));
const views = v => isObj(v) && v[V] || [v];
const eq = (a, b) => {
    const x = views(a), y = views(b);
    return x.length === y.length && x.every(p => y.some(q => eqP(p, q)));
};
function eqP(a, b) {
    if (!isObj(a) || !isObj(b)) return a === b;
    if (Array.isArray(a) !== Array.isArray(b)) return false;
    const k = Object.keys(a), l = Object.keys(b);
    return k.length === l.length && k.every(p => p in b && eq(a[p], b[p]));
}
// u ⊑ w: u has no information that w lacks.
const sub = (a, b) => views(a).every(p => views(b).some(q => subP(p, q)));
function subP(a, b) {
    if (!isObj(a) || !isObj(b)) return a === b;
    if (Array.isArray(a) && a.length !== b.length) return false;
    return Object.keys(a).every(p => p in b && sub(a[p], b[p]));
}
function make(us) {
    const max = [];
    for (const u of us) {
        if (max.some(w => subP(u, w))) continue;
        for (let i = max.length; i--;) if (subP(max[i], u)) max.splice(i, 1);
        max.push(u);
    }
    if (max.length === 1) return max[0];
    const j = max.reduce(joinP);
    Object.defineProperty(j, V, { value: max });
    return j;
}
const join = (a, b) => make([...views(a), ...views(b)]);
function joinP(a, b) {
    if (!isObj(a) || !isObj(b)) {
        if (a !== b) throw Error("incoherent");
        return a;
    }
    if (Array.isArray(a)) {
        if (a.length !== b.length) throw Error("length");
        return a.map((x, i) => join(x, b[i]));
    }
    const r = { ...a };
    for (const p in b) r[p] = p in r ? join(r[p], b[p]) : b[p];
    return r;
}
const has = (v, t) => views(v).every(u => members(t).some(m => hasP(u, m)));
function hasP(u, t) {
    if (t.k === "fn") return u instanceof Fn && u.ty === t.v;
    if (t.k === "lit") return u === t.v;
    if (!isObj(u) || Array.isArray(u) !== (t.k === "arr")) return false;
    if (t.k === "arr") return u.every(x => has(x, t.e));
    return Object.keys(u).every(p => t.f[p]) && Object.entries(t.f).every(([p, d]) => p in u ? has(u[p], d.t) : d.o);
}
// convert a value of type s to t. "T" members are opaque: { k: "var" } related only to itself; generic code can't inspect them.
function conv(v, s, t) {
    const out = [];
    for (const u of views(v)) {
        for (const p of members(s)) {
            if (p.k === "var") {
                if (members(t).some(q => q.k === "var")) out.push(u);
                continue;
            }
            if (!hasP(u, p)) continue;
            for (const q of members(t)) if (q.k !== "var" && leP(p, q)) out.push(convP(u, p, q));
        }
    }
    if (!out.length) throw Error("no view");
    return make(out);
}
function convP(u, p, q) {
    if (p.k === "lit") return u;
    if (p.k === "arr") return u.map(x => conv(x, p.e, q.e));
    const r = {};
    for (const k in q.f) if (k in u) r[k] = conv(u[k], p.f[k].t, q.f[k].t);
    return r;
}
// Content-based: ignores the source type. A view goes to every member of the target that its contents fit.
const fits = (u, q) => {
    if (q.k === "fn") {
        if (u instanceof Fn) throw new Unknown();
        return false;
    }
    if (q.k === "lit") return u === q.v;
    if (!isObj(u) || Array.isArray(u) !== (q.k === "arr")) return false;
    if (q.k === "arr") return u.every(x => fitsU(x, q.e));
    return Object.entries(q.f).every(([p, d]) => p in u ? fitsU(u[p], d.t) : d.o);
};
const fitsU = (v, t) => views(v).every(u => members(t).some(q => fits(u, q)));
function conv2(v, t) {
    const out = [];
    for (const u of views(v)) for (const q of members(t)) if (fits(u, q)) out.push(cut(u, q));
    if (!out.length) throw Error("no view");
    return make(out);
}
function cut(u, q) {
    if (q.k === "lit" || q.k === "fn") return u;
    if (q.k === "arr") return u.map(x => conv2(x, q.e));
    const r = {};
    for (const k in q.f) if (k in u) r[k] = conv2(u[k], q.f[k].t);
    return r;
}
// Nothing is dropped whichever members are involved.
const lossless = (s, t) => members(s).every(p => members(t).some(q => leP(p, q) && losslessP(p, q)));
const losslessP = (p, q) => p.k === "lit" || p.k === "fn" || (p.k === "arr" ? lossless(p.e, q.e) : Object.keys(p.f).every(k => q.f[k] && lossless(p.f[k].t, q.f[k].t)));
const gen = d => {
    const r = rnd(d ? 10 : 5);
    return r < 3 ? { k: "lit", v: [1, "s", 2][r] } : r < 5 ? { k: "fn", v: "fg"[r - 3] } : r < 9 ? genRec(d - 1) : { k: "arr", e: genU(d - 1) };
};
const genRec = d => {
    const f = {};
    for (const p of "xyz") if (rnd(2)) f[p] = { o: !rnd(3), t: genU(d) };
    return { k: "rec", f };
};
const genU = d => un(Array.from({ length: 1 + rnd(3) }, () => gen(Math.max(d, 0))));
const MODE = process.argv[2] === "content";
const mk = t => mkP(members(t)[rnd(members(t).length)]);
const mkP = t => t.k === "lit" ? t.v : t.k === "fn" ? fnPool["fg".indexOf(t.v)] : t.k === "arr" ? Array.from({ length: rnd(3) }, () => mk(t.e)) : Object.fromEntries(Object.entries(t.f).filter(([, d]) => !d.o || rnd(2)).map(([p, d]) => [p, mk(d.t)]));
const mutate = t =>
    un(
        members(t).flatMap(m =>
            m.k !== "rec" ? [m] : Array.from({ length: 1 + rnd(2) }, () => {
                const f = { ...m.f }, p = "xyz"[rnd(3)];
                if (f[p] && rnd(2)) rnd(2) ? delete f[p] : f[p] = { o: true, t: mutate(f[p].t) };
                else if (!f[p]) f[p] = { o: true, t: genU(0) };
                return { k: "rec", f };
            })
        ),
    );
const st = { conv: 0, sameAsStatic: 0, differs: 0, widen: 0, widenRejected: 0, multi: 0, narrow: 0, kept: 0, generic: 0, genericMulti: 0, genericSame: 0 };
const fail = (w, i, ...x) => {
    console.log(w, i, inspect(x, { depth: 12 }));
    process.exit(1);
};
{
    const R = v => ({ o: false, t: { k: "lit", v } }), O = v => ({ o: true, t: { k: "lit", v } }), rec = f => ({ k: "rec", f });
    const S = rec({ x: R(1), y: R(2), z: R(3) }), B = un([rec({ x: R(1) }), rec({ y: R(2) })]), C = un([rec({ x: R(1), y: O("s") }), rec({ y: R(2), x: O("t") })]);
    const c = conv(conv({ x: 1, y: 2, z: 3 }, S, B), B, C);
    console.log("c", c, "views", views(c), "plain read c.y:", c.y, "narrowed:", make(views(c).filter(u => u.y === 2)));
}

// T | P -> T | Q with T passed as a description. P must not contain functions.
const exact = (u, t) => members(t).some(m => exactP(u, m));
const exactP = (u, q) => fits(u, q) && (!isObj(u) || (q.k === "arr" ? u.every(x => views(x).every(y => exact(y, q.e))) : Object.keys(u).every(p => q.f[p] && views(u[p]).every(y => exact(y, q.f[p].t)))));
const widen = (v, T, P, Q) => make(views(v).flatMap(u => exact(u, P) ? views(conv2(u, un([T, Q]))) : [u]));
const s2 = { run: 0, lossy: 0, looksLikeBoth: 0, fromT: 0, dropped: 0, keptBecauseT: 0, rejected: 0, withFnInT: 0, inlinedCompared: 0 };
for (let i = 0; i < 900000; i++) {
    seed = i * 7919 + 13;
    const P = rnd(5) ? genRec(1) : genU(2), Q = mutate(P);
    const T = [() => mutate(P), () => P, () => genU(2), () => un([genRec(1), genRec(1)])][rnd(4)]();
    if (!le(P, Q)) continue;
    const lossy = !lossless(P, Q);
    if (hasFn(P)) {
        if (lossy) s2.rejected++;
        continue;
    }
    const src = rnd(2) ? T : P, v = mk(src);
    let r;
    try {
        r = widen(v, T, P, Q);
    }
    catch (e) {
        fail("needed to inspect a function / " + e.constructor.name, i, v, T, P, Q);
    }
    s2.run++;
    if (lossy) s2.lossy++;
    if (hasFn(T)) s2.withFnInT++;
    if (src === T) s2.fromT++;
    if (!has(r, un([T, Q]))) fail("false type", i, v, T, P, Q, r);
    if (has(v, T) && !eq(r, v)) fail("T value changed", i, v, T, P, Q, r);
    if (exact(v, P) && has(v, T) && lossy) s2.looksLikeBoth++;
    if (!eq(r, v)) s2.dropped++;
    else if (lossy && src === P && !has(v, Q)) s2.keptBecauseT++;
    if (!hasFn(T)) {
        const c = conv2(v, un([T, Q]));
        s2.inlinedCompared++;
        if (!eq(r, c)) fail("differs from writing T out", i, v, T, P, Q, r, c);
    }
}
console.log(s2);
