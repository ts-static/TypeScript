// Compares the conversions that the compiler emits with a model of the rules in docs/ts-static/type-theory.md.
// It converts random values between random unions of records, arrays and primitives. Functions, tuples, dictionaries
// and type parameters are not covered.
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
const rnd = n => (seed = (seed * 1103515245 + 12345) & 0x7fffffff, (seed >> 8) % n);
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
const canon = t => t.k === "un" ? "(" + t.m.map(canon).sort().join("|") + ")" : t.k === "rec" ? "{" + Object.keys(t.f).sort().map(p => p + (t.f[p].o ? "?" : "") + ":" + canon(t.f[p].t)) + "}" : t.k === "arr" ? canon(t.e) + "[]" : show(t);
const show = t => t.k === "un" ? t.m.map(show).join(" | ") : t.k === "rec" ? "{ " + Object.entries(t.f).map(([p, d]) => p + (d.o ? "?" : "") + ": " + show(d.t)).join("; ") + " }" : t.k === "arr" ? "(" + show(t.e) + ")[]" : t.k === "lit" ? JSON.stringify(t.v) : t.k === "str" ? "string" : t.k === "num" ? "double" : t.k === "nul" ? "null" : "undefined";
const le = (a, b) => mem(a).every(x => mem(b).some(y => leP(x, y)));
const leP = (a, b) =>
    b.k === "str" ? a.k === "str" || a.k === "lit" : a.k !== b.k ? false : a.k === "lit" ? a.v === b.v : a.k === "arr" ? le(a.e, b.e) : a.k !== "rec" ? true :
        Object.entries(b.f).every(([p, d]) => {
            const s = a.f[p];
            return s ? (d.o || !s.o) && le(s.t, d.t) : d.o;
        });
const legal = t => t.k === "un" ? t.m.every((q, i) => legal(q) && !t.m.slice(0, i).some(p => (p.k === "rec" || p.k === "arr") && leP(q, p))) : t.k === "rec" ? Object.values(t.f).every(d => legal(d.t)) : t.k === "arr" ? legal(t.e) : true;
const plain = d => {
    const r = rnd(10);
    if (d <= 0 || r < 3) return r < 2 ? { k: "lit", v: pick(lits) } : { k: pick(["str", "str", "num", "und"]) };
    if (r <= 5) return { k: "arr", e: type(d - 1) };
    return rec(d);
};
const rec = d => {
    const f = {};
    for (const p of ["p", "q", "r"]) if (rnd(3)) f[p] = { o: rnd(2) === 0, t: type(d - 1) };
    return { k: "rec", f };
};
const type = d => {
    const n = pick([1, 1, 2, 2, 3]);
    return un(Array.from({ length: n }, () => d > 1 ? (rnd(5) ? rec(d) : { k: "arr", e: type(d - 1) }) : plain(d)));
};
// A target derived from the source: drop properties, make them optional, widen, reorder.
const relax = t => t.k === "un" ? un(t.m.map(relax)) : t.k === "rec" ? { k: "rec", f: Object.fromEntries(Object.entries(t.f).filter(() => rnd(3)).map(([p, d]) => [p, { o: d.o || rnd(4) === 0, t: rnd(3) ? relax(d.t) : d.t }])) } : t.k === "arr" ? { k: "arr", e: relax(t.e) } : t;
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
        case "arr":
            return Array.from({ length: rnd(3) }, () => value(p.e));
    }
    const o = {};
    for (const [n, d] of Object.entries(p.f)) if (!d.o || rnd(2)) o[n] = value(d.t);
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
        case "arr":
            return Array.isArray(v) && v.every(e => bel(e, p.e));
    }
    return typeof v === "object" && v !== null && !Array.isArray(v) && Object.keys(v).every(n => p.f[n] && bel(v[n], p.f[n].t)) && Object.entries(p.f).every(([n, d]) => d.o || Object.hasOwn(v, n));
};
const conv = (v, S, T) => {
    let P = mem(S).find(p => belP(v, p));
    if (!P) throw Error("untyped value");
    let Q = mem(T).find(q => leP(P, q));
    if (!Q && P.k === "rec") {
        P = { k: "rec", f: Object.fromEntries(Object.entries(P.f).map(([n, d]) => [n, Object.hasOwn(v, n) || !d.o ? { o: d.o, t: mem(d.t).find(p => belP(v[n], p)) } : d])) };
        Q = mem(T).find(q => leP(P, q));
    }
    if (!Q) throw Error("no member");
    if (Q.k === "arr") return v.map(e => conv(e, P.e, Q.e));
    if (Q.k !== "rec") return v;
    return Object.fromEntries(Object.entries(v).filter(([n]) => Q.f[n]).map(([n, x]) => [n, conv(x, P.f[n].t, Q.f[n].t)]));
};
const cases = [];
while (cases.length < +N) {
    const S = type(1 + rnd(2));
    if (!legal(S)) continue;
    let T = shuffle(relax(S));
    if (rnd(3) === 0) T = un([T, relax(S)]);
    if (!legal(T) || canon(S) === canon(T) || !rnd(4) && !mem(S).some(p => p.k === "rec")) continue;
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
let checked = 0, wrong = 0;
const j = v => JSON.stringify(v, (k, x) => x === undefined ? "__u" : x && typeof x === "object" && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort()) : x);
for (const i of live) {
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
console.log({ seed: seed0, cases: cases.length, accepted: live.length, checked, wrong, codes });
for (const c of Object.keys(examples)) for (const i of (examples[c] ?? []).slice(0, 3)) console.log(c, show(cases[i][0]), "  =>  ", show(cases[i][1]));
