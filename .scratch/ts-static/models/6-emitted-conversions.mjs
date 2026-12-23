// Compares the conversions that the compiler emits with a model of the rules in docs/ts-static/type-theory.md.
// Where no value can lose a property, no code may be emitted.
// It converts random values between random unions of records, dictionaries, arrays, tuples and primitives. Functions
// and type parameters are not covered.
//
// Types: { k: "un", m: members }, { k: "rec", f: { name: { o: optional, t: type } }, i?: type of all other properties },
// { k: "tup", e: [{ o: optional, t: type }], r?: type of all further elements }, { k: "lit", v: value } and primitives.
// An array is a tuple without e.
// Usage: node 6-emitted-conversions.mjs <tsc binary> [seed] [cases]
// The binary is built with: go -C tsc build -o <tsc binary> ./cmd/tsc
import { execFileSync } from "node:child_process";
import {
    mkdtempSync,
    rmSync,
    writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import {
    join,
    resolve,
} from "node:path";
const [, , binary, seed0 = "1", N = "1500"] = process.argv;
if (!binary) throw new Error("Usage: node 6-emitted-conversions.mjs <tsc binary> [seed] [cases]");
const tsc = resolve(binary);
let seed = +seed0 * 7919 + 13;
const rnd = n => (seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff, (seed >> 8) % n);
const pick = a => a[rnd(a.length)];
const lits = ["a", "b", "c"];
const mem = t => t.k === "un" ? t.m : [t];
const un = m => {
    m = m.flatMap(mem);
    const u = [];
    for (const t of m) if (!u.some(x => same(x, t))) u.push(t);
    const r = u.filter(t => !(t.k === "lit" && u.some(x => x.k === "str")));
    return r.length === 1 ? r[0] : { k: "un", m: r };
};
const same = (a, b) => le(a, b) && le(b, a) && canon(a) === canon(b);
const canon = t => t.k === "un" ? "(" + t.m.map(canon).sort().join("|") + ")" : t.k === "rec" ? "{" + Object.keys(t.f).sort().map(p => p + (t.f[p].o ? "?" : "") + ":" + canon(t.f[p].t)) + (t.i ? "|*:" + canon(t.i) : "") + "}" : t.k === "tup" ? "[" + t.e.map(d => (d.o ? "?" : "") + canon(d.t)) + "|" + (t.r ? canon(t.r) : "") + "]" : show(t);
const isArr = t => t.k === "tup" && !t.e.length && t.r;
const min = t => t.e.filter(d => !d.o).length;
const max = t => t.r ? Infinity : t.e.length;
const el = (t, i) => i < t.e.length ? t.e[i].t : t.r;
const show = t => t.k === "un" ? t.m.map(show).join(" | ") : t.k === "rec" ? "{ " + [...Object.entries(t.f).map(([p, d]) => p + (d.o ? "?" : "") + ": " + show(d.t)), ...t.i ? ["[key: string]: " + show(t.i)] : []].join("; ") + " }" : t.k === "tup" ? isArr(t) ? "(" + show(t.r) + ")[]" : "[" + [...t.e.map(d => d.o ? "(" + show(d.t) + ")?" : show(d.t)), ...t.r ? ["...(" + show(t.r) + ")[]"] : []].join(", ") + "]" : t.k === "lit" ? JSON.stringify(t.v) : t.k === "str" ? "string" : t.k === "num" ? "double" : t.k === "nul" ? "null" : "undefined";
// TypeScript rejects a conversion to a record whose properties are all optional if the source has none of them.
const weak = (a, b) => Object.keys(a.f).length > 0 && Object.keys(b.f).length > 0 && !b.i && Object.entries(b.f).every(([p, d]) => d.o && !a.f[p]);
// TypeScript takes an optional element to be `undefined` where the target has a rest element.
const leElements = (a, b) => [...a.e, ...b.e, 0].every((_, i) => !el(a, i) || !el(b, i) || le(a.e[i]?.o && !b.e[i] ? un([a.e[i].t, { k: "und" }]) : el(a, i), el(b, i)));
const le = (a, b) => mem(a).every(x => mem(b).some(y => leP(x, y)));
const leP = (a, b) =>
    b.k === "str" ? a.k === "str" || a.k === "lit" : a.k !== b.k ? false : a.k === "lit" ? a.v === b.v : a.k === "tup" ? min(a) >= min(b) && max(a) <= max(b) && leElements(a, b) : a.k !== "rec" ? true : !weak(a, b) &&
        Object.entries(b.f).every(([p, d]) => {
            const s = a.f[p] ?? (a.i && { o: true, t: a.i });
            return s ? (d.o || !s.o) && le(s.t, d.t) : d.o;
        }) && (!b.i || [...Object.entries(a.f).filter(([p]) => !b.f[p]).map(([, d]) => d.t), ...a.i ? [a.i] : []].every(t => le(t, b.i)));
const legal = t => t.k === "un" ? t.m.every((q, i) => legal(q) && !t.m.slice(0, i).some(p => (p.k === "rec" || p.k === "tup") && leP(q, p))) : t.k === "rec" ? Object.values(t.f).every(d => legal(d.t)) && (!t.i || legal(t.i)) : t.k === "tup" ? t.e.every(d => legal(d.t)) && (!t.r || legal(t.r)) : true;
const plain = d => {
    const r = rnd(10);
    if (d <= 0 || r < 3) return r < 2 ? { k: "lit", v: pick(lits) } : { k: pick(["str", "str", "num", "und"]) };
    if (r <= 5) return tup(d);
    return rec(d);
};
const tup = d => {
    if (rnd(2)) return { k: "tup", e: [], r: type(d - 1) };
    const n = rnd(4), required = rnd(n + 1);
    return { k: "tup", e: Array.from({ length: n }, (_, i) => ({ o: i >= required, t: type(d - 1) })), r: n && !rnd(3) ? type(d - 1) : undefined };
};
const rec = d => {
    if (!rnd(4)) {
        const i = type(d - 1);
        return { k: "rec", f: rnd(3) ? {} : { p: { o: rnd(2) === 0, t: pick(mem(i)) } }, i };
    }
    const f = {};
    for (const p of ["p", "q", "r"]) if (rnd(3)) f[p] = { o: rnd(2) === 0, t: type(d - 1) };
    return { k: "rec", f };
};
const type = d => {
    const n = pick([1, 1, 2, 2, 3]);
    return un(Array.from({ length: n }, () => d > 1 ? (rnd(3) ? rec(d) : tup(d)) : plain(d)));
};
// A target derived from the source: drop properties, make them optional, widen, reorder.
const relax = t => t.k === "un" ? un(t.m.map(relax)) : t.k === "rec" ? { k: "rec", i: t.i && (rnd(2) ? relax(t.i) : t.i), f: Object.fromEntries(Object.entries(t.f).filter(() => rnd(3)).map(([p, d]) => [p, { o: d.o || rnd(4) === 0, t: rnd(3) ? relax(d.t) : d.t }])) } : t.k === "tup" ? { k: "tup", e: t.e.map((d, i) => ({ o: d.o || t.e.slice(i).every(d => d.o), t: rnd(3) ? relax(d.t) : d.t })), r: t.r && relax(t.r) } : t;
const shuffle = t => t.k === "un" ? { k: "un", m: t.m.map(x => [rnd(1000), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]) } : t;
const value = t => {
    const p = pick(mem(t));
    switch (p.k) {
        case "lit":
            return p.v;
        case "str":
            return pick([...lits, "z"]);
        case "num":
            return pick([1, 2]);
        case "nul":
            return null;
        case "und":
            return undefined;
        case "tup":
            return Array.from({ length: Math.min(max(p), min(p) + rnd(3)) }, (_, i) => value(el(p, i)));
    }
    const o = {};
    for (const [n, d] of Object.entries(p.f)) if (!d.o || rnd(2)) o[n] = value(d.t);
    if (p.i) { for (const n of ["p", "q", "s"]) if (!p.f[n] && !rnd(3)) o[n] = value(p.i); }
    return o;
};
const bel = (v, t) => mem(t).some(p => belP(v, p));
const belP = (v, p) => {
    switch (p.k) {
        case "lit":
            return v === p.v;
        case "str":
            return typeof v === "string";
        case "num":
            return typeof v === "number";
        case "nul":
            return v === null;
        case "und":
            return v === undefined;
        case "tup":
            return Array.isArray(v) && v.length >= min(p) && v.length <= max(p) && v.every((e, i) => bel(e, el(p, i)));
    }
    return typeof v === "object" && v !== null && !Array.isArray(v) && Object.keys(v).every(n => (p.f[n] || p.i) && bel(v[n], p.f[n]?.t ?? p.i)) && Object.entries(p.f).every(([n, d]) => d.o || Object.hasOwn(v, n));
};
const conv = (v, S, T) => {
    let P = mem(S).find(p => belP(v, p));
    if (!P) throw Error("untyped value");
    let Q = mem(T).find(q => leP(P, q));
    if (!Q && P.k === "rec") {
        P = { k: "rec", i: P.i, f: Object.fromEntries(Object.entries(P.f).map(([n, d]) => [n, Object.hasOwn(v, n) || !d.o ? { o: d.o, t: mem(d.t).find(p => belP(v[n], p)) } : d])) };
        Q = mem(T).find(q => leP(P, q));
    }
    if (!Q && P.k === "tup") {
        P = { k: "tup", r: P.r, e: P.e.map((d, i) => ({ o: d.o, t: i < v.length ? mem(d.t).find(p => belP(v[i], p)) : d.t })) };
        Q = mem(T).find(q => leP(P, q));
    }
    if (!Q) throw Error("no member");
    if (Q.k === "tup") return v.map((e, i) => conv(e, el(P, i), el(Q, i)));
    if (Q.k !== "rec") return v;
    return Object.fromEntries(Object.entries(v).filter(([n]) => Q.f[n] || Q.i).map(([n, x]) => [n, conv(x, P.f[n]?.t ?? P.i, Q.f[n]?.t ?? Q.i)]));
};
// Whether some value could lose a property, going by the types. Undefined if a member has to be split.
const drops = (S, T) => {
    const all = mem(S).map(P => {
        const Q = mem(T).find(q => leP(P, q));
        if (!Q) return undefined;
        if (P.k === "tup") return any([...P.e, ...Q.e, 0].map((_, i) => el(P, i) && el(Q, i) && drops(el(P, i), el(Q, i))));
        if (P.k !== "rec") return false;
        if (P.i && !Q.i || !Q.i && Object.keys(P.f).some(n => !Q.f[n])) return true;
        return any([...new Set([...Object.keys(P.f), ...Object.keys(Q.f)])].filter(n => P.f[n] || P.i).map(n => drops(P.f[n]?.t ?? P.i, Q.f[n]?.t ?? Q.i)).concat(P.i ? drops(P.i, Q.i) : false));
    });
    return any(all);
};
const any = results => results.includes(true) ? true : results.includes(undefined) ? undefined : false;
const cases = [];
while (cases.length < +N) {
    const S = type(1 + rnd(2));
    if (!legal(S)) continue;
    let T = shuffle(relax(S));
    if (rnd(3) === 0) T = un([T, relax(S)]);
    if (!legal(T) || canon(S) === canon(T) || !rnd(4) && !mem(S).some(p => p.k === "rec" || p.k === "tup")) continue;
    cases.push([S, T]);
}
const dir = join(mkdtempSync(join(tmpdir(), "ts-static-")), "/");
process.on("exit", () => rmSync(dir, { recursive: true }));
writeFileSync(dir + "package.json", '{"type":"module"}');
let live = cases.map((_, i) => i), codes = {}, examples = {};
for (let round = 0;; round++) {
    writeFileSync(dir + "t.ts", live.map(i => `export const c${i} = (v: ${show(cases[i][0])}): ${show(cases[i][1])} => v;`).join("\n") + "\n");
    let out = "";
    try {
        execFileSync(tsc, ["--static", "--target", "esnext", "--module", "esnext", "--pretty", "false", "--outDir", dir + "o", dir + "t.ts"], { maxBuffer: 1e9 });
    }
    catch (e) {
        out = e.stdout + "" + e.stderr;
    }
    const bad = new Set();
    for (const m of out.matchAll(/t\.ts\((\d+),\d+\): error (TS\d+)/g)) {
        const l = +m[1] - 1;
        if (!bad.has(l)) {
            codes[m[2]] = (codes[m[2]] ?? 0) + 1;
            (examples[m[2]] ??= []).push(live[l]);
        }
        bad.add(l);
    }
    if (!bad.size) {
        if (out) console.log(out.slice(0, 500));
        break;
    }
    live = live.filter((_, l) => !bad.has(l));
}
const js = await import(dir + "o/t.js");
let checked = 0, wrong = 0, unchanged = 0;
const j = v => JSON.stringify(v, (k, x) => x === undefined ? "__u" : x && typeof x === "object" && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort()) : x);
for (const i of live) {
    if (drops(...cases[i]) === false) {
        unchanged++;
        if (js["c" + i].toString() !== "(v) => v" && wrong++ < 4) console.log("WRONG", show(cases[i][0]), "\n  =>", show(cases[i][1]), "\n  drops nothing but is converted");
    }
    for (let n = 0; n < 12; n++) {
        const [S, T] = cases[i], v = value(S);
        let e, a;
        try {
            e = j(conv(v, S, T));
        }
        catch (x) {
            e = "model: " + x.message;
        }
        try {
            a = j(js["c" + i](v));
        }
        catch (x) {
            a = "threw " + x.message;
        }
        checked++;
        if (a !== e && wrong++ < 4) console.log("WRONG", show(S), "\n  =>", show(T), "\n  value", j(v), "\n  expected", e, "\n  actual  ", a);
    }
}
if (wrong) process.exitCode = 1;
console.log({ seed: seed0, cases: cases.length, accepted: live.length, checked, unchanged, wrong, codes });
for (const c of Object.keys(examples)) for (const i of (examples[c] ?? []).slice(0, 3)) console.log(c, show(cases[i][0]), "  =>  ", show(cases[i][1]));
