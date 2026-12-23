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
    if (a.k === "lit") return a.v === b.v;
    if (a.k === "arr") return le(a.e, b.e);
    return Object.entries(b.f).every(([p, d]) => {
        const s = a.f[p];
        return s ? (d.o || !s.o) && le(s.t, d.t) : d.o;
    });
}
const isObj = v => typeof v === "object" && v !== null;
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
    if (q.k === "lit") return u;
    if (q.k === "arr") return u.map(x => conv2(x, q.e));
    const r = {};
    for (const k in q.f) if (k in u) r[k] = conv2(u[k], q.f[k].t);
    return r;
}
// Nothing is dropped whichever members are involved.
const lossless = (s, t) => members(s).every(p => members(t).some(q => leP(p, q) && losslessP(p, q)));
const losslessP = (p, q) => p.k === "lit" || (p.k === "arr" ? lossless(p.e, q.e) : Object.keys(p.f).every(k => q.f[k] && lossless(p.f[k].t, q.f[k].t)));
const gen = d => {
    const r = rnd(d ? 8 : 3);
    return r < 3 ? { k: "lit", v: [1, "s", 2][r] } : r < 7 ? genRec(d - 1) : { k: "arr", e: genU(d - 1) };
};
const genRec = d => {
    const f = {};
    for (const p of "xyz") if (rnd(2)) f[p] = { o: !rnd(3), t: genU(d) };
    return { k: "rec", f };
};
const genU = d => un(Array.from({ length: 1 + rnd(3) }, () => gen(Math.max(d, 0))));
const MODE = process.argv[2] === "content";
const mk = t => {
    const m = members(t)[rnd(members(t).length)];
    return conv(mkP(m), m, t);
};
const mkP = t => t.k === "lit" ? t.v : t.k === "arr" ? Array.from({ length: rnd(3) }, () => mk(t.e)) : Object.fromEntries(Object.entries(t.f).filter(([, d]) => !d.o || rnd(2)).map(([p, d]) => [p, mk(d.t)]));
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
for (let i = 0; i < 250000; i++) {
    seed = i * 7919 + 13;
    let t = rnd(4) ? un([genRec(1), genRec(1), genRec(1)].slice(rnd(3))) : genU(2), v = mk(t);
    if (!has(v, t)) fail("mk", i, v, t);
    for (let s = 0; s < 5; s++) {
        if (!eq(MODE ? conv2(v, t) : conv(v, t, t), v)) fail("identity", i, v, t, conv(v, t, t));
        const n = rnd(5) ? mutate(t) : genU(2);
        if (le(t, n)) {
            const n1 = conv(v, t, n), n2 = conv2(v, n);
            if (!has(n2, n)) fail("content conv", i, v, t, n, n2);
            eq(n1, n2) ? st.sameAsStatic++ : st.differs++;
            v = MODE ? n2 : n1;
            t = n;
            st.conv++;
            if (views(v).length > 1) st.multi++;
            if (!has(v, t)) fail("conv", i, v, t);
        }
        // Generic code: v: T returned as T | e1 is unchanged. Compare with the same program where T is known.
        const e1 = rnd(2) ? genRec(1) : genU(1), e2 = mutate(e1), u1 = un([t, e1]);
        const c1 = MODE ? conv2(v, u1) : conv(v, t, u1);
        st.generic++;
        if (views(v).length > 1) st.genericMulti++;
        if (!has(v, u1)) fail("generic type", i);
        if (!eq(v, c1)) fail("generic differs", i, v, t, e1, c1);
        if (le(e1, e2)) {
            if (lossless(e1, e2)) {
                const w = mk(e1);
                st.widen++;
                if (!has(w, un([t, e2]))) fail("generic widen", i, w, t, e1, e2);
            }
            else st.widenRejected++;
        }
        const ms = members(t);
        if (ms.every(m => m.k === "rec")) {
            for (const p of "xyz") {
                if (ms.every(m => m.f[p])) {
                    const w = v[p];
                    if (w !== undefined && !has(w, un(ms.map(m => m.f[p].t)))) fail("read", i, v, p, t);
                    if (!isObj(w)) {
                        for (const c of [1, 2, "s", undefined]) {
                            const k = views(v).filter(u => (u[p] === c) === (w === c));
                            st.narrow++;
                            if (!k.length) fail("empty", i, v, p, c);
                            if (k.length < views(v).length) st.kept++;
                            const nt = un(ms.filter(m => w === c ? (c === undefined ? m.f[p].o : members(m.f[p].t).some(l => l.v === c)) : m.f[p].o && c !== undefined || members(m.f[p].t).some(l => l.v !== c)));
                            if (!has(make(k), nt)) fail("narrow", i, v, p, c, nt);
                        }
                    }
                }
            }
        }
    }
}
console.log(st);
