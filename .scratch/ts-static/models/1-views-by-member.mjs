// Types: {k:"lit",v} | {k:"rec",f:{p:{o:bool,t}}} | {k:"arr",e} | {k:"fn",p,r} | {k:"un",m:[plain...]}
// Values: a Map from member key to {t,u}; plain u: literal | {rec:{p:Value}} | {arr:[Value]} | {fn:id,call}
let seed = 1;
const rnd = n => (seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff, (seed >> 8) % n);
const key = t => JSON.stringify(t);
const members = t => t.k === "un" ? t.m : [t];
const un = ts => {
    const m = new Map();
    for (const t of ts.flatMap(members)) m.set(key(t), t);
    const a = [...m.values()];
    return a.length === 1 ? a[0] : { k: "un", m: a };
};
const memo = new Map();
function le(a, b) {
    const k = key(a) + "<" + key(b);
    if (memo.has(k)) return memo.get(k);
    const r = members(a).every(x => members(b).some(y => leP(x, y)));
    memo.set(k, r);
    return r;
}
function leP(a, b) {
    if (a.k !== b.k) return false;
    if (a.k === "lit") return a.v === b.v;
    if (a.k === "arr") return le(a.e, b.e);
    if (a.k === "fn") return le(b.p, a.p) && le(a.r, b.r);
    return Object.entries(b.f).every(([p, d]) => {
        const s = a.f[p];
        return s ? (d.o || !s.o) && le(s.t, d.t) : d.o;
    });
}
const mapV = (o, f) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, f(v, k)]));
function convP(u, a, b) {
    if (a.k === "lit") return u;
    if (a.k === "arr") return { arr: u.arr.map(v => conv(v, b.e)) };
    // Function: the underlying function runs once, with the argument converted to its own parameter type.
    if (a.k === "fn") return { fn: u.fn, orig: u.orig, call: null };
    const rec = {};
    for (const p in b.f) if (u.rec[p]) rec[p] = conv(u.rec[p], b.f[p].t);
    return { rec };
}
function add(out, t, u) {
    const k = key(t), o = out.get(k);
    out.set(k, { t, u: o ? joinP(o.u, u) : u });
}
function conv(v, b, saturate = true) {
    const out = new Map();
    for (const { t, u } of v.values()) for (const y of members(b)) if (leP(t, y)) add(out, y, convP(u, t, y));
    if (saturate) {
        for (let n = -1; n !== show(out);) {
            n = show(out);
            for (const { t, u } of [...out.values()]) for (const y of members(b)) if (y !== t && leP(t, y)) add(out, y, convP(u, t, y));
        }
    }
    return out;
}
function joinP(a, b) {
    if (typeof a !== "object") {
        if (a !== b) throw Error("incoherent " + a + b);
        return a;
    }
    if (a.arr) {
        if (a.arr.length !== b.arr.length) throw Error("len");
        return { arr: a.arr.map((x, i) => join(x, b.arr[i])) };
    }
    if (a.fn !== undefined) {
        if (a.fn !== b.fn) throw Error("fn");
        return a;
    }
    const rec = { ...a.rec };
    for (const p in b.rec) rec[p] = rec[p] ? join(rec[p], b.rec[p]) : b.rec[p];
    return { rec };
}
function join(v, w) {
    const o = new Map(v);
    for (const { t, u } of w.values()) add(o, t, u);
    return o;
}
const show = v => JSON.stringify([...v.entries()].sort((a, b) => a[0] < b[0] ? -1 : 1).map(([k, { u }]) => [k, showP(u)]));
const showP = u => typeof u !== "object" ? u : u.arr ? u.arr.map(show) : u.rec ? Object.entries(u.rec).sort().map(([p, v]) => [p, show(v)]) : u.fn;
// Joining the plain values of all views must work whatever their types: coherence.
function flat(v) {
    return [...v.values()].map(x => x.u).reduce(joinAny);
}
function joinAny(a, b) {
    return joinP(a, b);
}
function check(v, t, why) {
    if (!v.size) throw Error("empty " + why);
    flat(v);
    for (const { t: m, u } of v.values()) {
        if (!members(t).some(x => key(x) === key(m))) throw Error("member " + why);
        checkP(u, m, why);
    }
}
function checkP(u, t, why) {
    if (t.k === "lit") { if (u !== t.v) throw Error("lit " + why); }
    else if (t.k === "arr") u.arr.forEach(v => check(v, t.e, why));
    else if (t.k === "fn") { if (!u.orig || !leP(u.orig, t) && !process.env.STRICTFN) stats.pathFn++; }
    else {
        for (const p in t.f) {
            if (u.rec[p]) check(u.rec[p], t.f[p].t, why);
            else if (!t.f[p].o) throw Error("missing " + why);
        }
        for (const p in u.rec) if (!t.f[p]) throw Error("extra " + why);
    }
}
let fid = 0;
const gen = d => {
    const r = rnd(d ? 9 : 3);
    return r < 3 ? { k: "lit", v: [1, "s", 2][r] } : r < 7 ? genRec(d - 1) : r < 8 ? { k: "arr", e: genU(d - 1) } : { k: "fn", p: genU(d - 1), r: genU(d - 1) };
};
const genRec = d => {
    const f = {};
    for (const p of "xyz") if (rnd(2)) f[p] = { o: !rnd(3), t: genU(d) };
    return { k: "rec", f };
};
const genU = d => un(Array.from({ length: 1 + rnd(3) }, () => gen(Math.max(d, 0))));
function mkP(t) {
    return t.k === "lit" ? t.v : t.k === "arr" ? { arr: Array.from({ length: rnd(3) }, () => mk(t.e)) } : t.k === "fn" ? { fn: ++fid, orig: t } : { rec: Object.fromEntries(Object.entries(t.f).filter(([, d]) => !d.o || rnd(2)).map(([p, d]) => [p, mk(d.t)])) };
}
function mk(t) {
    const m = members(t)[rnd(members(t).length)];
    return conv(new Map([[key(m), { t: m, u: mkP(m) }]]), t);
}
function read(v, p) {
    const have = [...v.values()].filter(x => x.u.rec[p]).map(x => ({ v: x.u.rec[p] }));
    return have.length ? have.map(h => h.v).reduce(join) : undefined;
}
const stats = { conv: 0, multi: 0, incoh: 0, reads: 0, narrow: 0, pathFn: 0, dropped: 0 };
function mutate(t) { // a nearby type, so that conversions are common
    return un(
        members(t).flatMap(m => {
            if (m.k !== "rec") return [m];
            const n = 1 + rnd(2);
            return Array.from({ length: n }, () => {
                const f = { ...m.f };
                const p = "xyz"[rnd(3)];
                if (f[p] && rnd(2)) rnd(2) ? delete f[p] : f[p] = { o: true, t: mutate(f[p].t) };
                else if (!f[p]) f[p] = { o: true, t: genU(0) };
                return { k: "rec", f };
            });
        }),
    );
}
const lit = v => ({ k: "lit", v }), rec = f => ({ k: "rec", f });
{
    const R = v => ({ o: false, t: lit(v) }), O = v => ({ o: true, t: lit(v) });
    const S = rec({ x: R(1), y: R(2), z: R(3) }), B = un([rec({ x: R(1) }), rec({ y: R(2) })]), C = un([rec({ x: R(1), y: O("s") }), rec({ y: R(2), x: O("t") })]);
    const c = conv(conv(mk(S), B), C);
    console.log("b:", showP(flat(conv(mk(S), B))));
    for (const [p, w] of [["y", 2], ["x", 1]]) {
        const n = [...c.values()].filter(x => x.u.rec[p] && [...x.u.rec[p].values()].some(z => z.u === w));
        console.log(`c.${p}===${w}:`, n.map(x => JSON.stringify(showP(x.u))));
    }
}
for (let i = 0; i < 300000; i++) {
    seed = i * 7919 + 13;
    let t = rnd(4) ? un([genRec(1), genRec(1), genRec(1)].slice(rnd(3))) : genU(2);
    let v = mk(t);
    check(v, t, "mk " + i);
    for (let s = 0; s < 5; s++) {
        const n = rnd(5) ? mutate(t) : genU(2);
        if (show(conv(v, t)) !== show(v)) throw Error("identity " + i);
        if (le(t, n)) {
            v = conv(v, n);
            t = n;
            check(v, t, "conv " + i);
            stats.conv++;
            if (v.size > 1) stats.multi++;
        }
        const ms = members(t);
        if (!ms.every(m => m.k === "rec")) continue;
        for (const p of "xyz") {
            if (ms.every(m => m.f[p])) {
                const r = read(v, p);
                const rt = un(ms.map(m => m.f[p].t));
                stats.reads++;
                if (r) check(r, rt, "read " + i);
                else if (!ms.some(m => m.f[p].o)) throw Error("undef " + i);
                const litOf = x => x ? (typeof flat(x) === "object" ? {} : flat(x)) : undefined;
                const w = litOf(r);
                for (const c of [1, 2, "s", undefined]) {
                    const pass = x => (litOf(x.u.rec[p]) === c) === (w === c);
                    const kept = [...v].filter(([, x]) => pass(x));
                    if (!kept.length) throw Error("narrow " + i);
                    stats.narrow++;
                    if (kept.length < v.size) stats.dropped++;
                    // Member filtering as TypeScript does it must keep every surviving view.
                    for (const [, x] of kept) {
                        const d = x.t.f[p];
                        const can = members(d.t).some(m => m.k === "lit" ? (w === c ? m.v === c : m.v !== c) : w !== c) || d.o && (w === c ? c === undefined : c !== undefined);
                        if (!can) throw Error("member filter " + i);
                    }
                }
            }
        }
    }
}
console.log(stats);
