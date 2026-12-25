// Compares the conversions that the compiler emits with a model of the rules in docs/ts-static/type-theory.md.
// Where no value can lose a property or become a `double` or `decimal`, no code may be emitted.
// It converts random values between random unions of records, dictionaries, arrays, tuples and primitives. With
// "functions", there are also functions without parameters, and every result is converted a second time, which shows
// whether its functions have the right labels. Parameters and type parameters are not covered.
//
// Types: { k: "un", m: members }, { k: "rec", f: { name: { o: optional, t: type } } }, a dictionary also has i: type of the entries,
// and its known keys in f, which are never optional,
// { k: "tup", e: [{ o: optional, t: type }], r?: type of all further elements }, { k: "lit", v: value },
// { k: "fn", r: result } and primitives. In the model, the value of a function is { fn: its current type, v: its result }.
// An array is a tuple without e. The value of a literal is a JavaScript string, bigint (`1`) or number (`1.0`).
// With "inherited", the properties have names such as `constructor`, which JavaScript objects inherit.
// Usage: node 6-emitted-conversions.mjs <tsc binary> [seed] [cases] [functions|inherited]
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
const [, , binary, seed0 = "1", N = "1500", mode] = process.argv;
if (!binary) throw new Error("Usage: node 6-emitted-conversions.mjs <tsc binary> [seed] [cases] [functions|inherited]");
const functions = mode === "functions";
// With "inherited", the compiled code has names that JavaScript objects inherit.
const inheritedNames = mode === "inherited" ? { p: "constructor", q: "__proto__", r: "toString", s: "valueOf" } : {};
const originalNames = Object.fromEntries(Object.entries(inheritedNames).map(([n, inherited]) => [inherited, n]));
const nameOf = n => inheritedNames[n] ?? n;
const rename = (v, names) => Array.isArray(v) ? v.map(e => rename(e, names)) : v && Object.getPrototypeOf(v) === Object.prototype ? Object.fromEntries(Object.entries(v).map(([n, e]) => [Object.hasOwn(names, n) ? names[n] : n, rename(e, names)])) : v;
const tsc = resolve(binary);
let seed = +seed0 * 7919 + 13;
const rnd = n => (seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff, (seed >> 8) % n);
const pick = a => a[rnd(a.length)];
const lits = ["a", "b", "c", 1n, 2n, 1, 1.5];
// The model of a `decimal`. The compiled code gets the one of the runtime instead.
class Dec {
    constructor(text) {
        this.text = text;
    }
}
const isNumber = t => t.k === "lit" && typeof t.v !== "string";
const isDouble = t => t.k === "num" || t.k === "lit" && typeof t.v === "number";
const bases = { str: "string", num: "number", big: "bigint" };
const isBase = (b, a) => bases[b.k] !== undefined && a.k === "lit" && typeof a.v === bases[b.k];
const mem = t => t.k === "un" ? t.m : [t];
const un = m => {
    m = m.flatMap(mem);
    const u = [];
    for (const t of m) if (!u.some(x => same(x, t))) u.push(t);
    const r = u.filter(t => !(t.k === "lit" && u.some(x => isBase(x, t))));
    return r.length === 1 ? r[0] : { k: "un", m: r };
};
const same = (a, b) => le(a, b) && le(b, a) && canon(a) === canon(b);
// `undefined` is accepted for an optional property and for an entry of a dictionary, and left out. An optional property never
// contains it, so `p?: T | undefined` is written for some of them. The union without members is the type of one that is always
// missing.
const defined = t => ({ k: "un", m: mem(t).filter(p => p.k !== "und") });
const hasUndefined = t => mem(t).some(p => p.k === "und");
const property = (o, t) => ({ o, t: o && hasUndefined(t) ? un([defined(t)]) : t });
const accepted = (t, d) => d.o && !hasUndefined(d.t) ? defined(t) : t;
const showProperty = d => !mem(d.t).length ? "undefined" : d.o && canon(d.t).length % 3 === 0 ? paren(d.t) + " | undefined" : show(d.t);
const canon = t => t.k === "un" ? "(" + t.m.map(canon).sort().join("|") + ")" : t.k === "rec" ? "{" + Object.keys(t.f).sort().map(p => p + (t.f[p].o ? "?" : "") + ":" + canon(t.f[p].t)) + (t.i ? "|*:" + canon(t.i) : "") + "}" : t.k === "tup" ? "[" + t.e.map(d => (d.o ? "?" : "") + canon(d.t)) + "|" + (t.r ? canon(t.r) : "") + "]" : t.k === "fn" ? "()=>(" + canon(t.r) + ")" : show(t);
const isArr = t => t.k === "tup" && !t.e.length && t.r;
const min = t => t.e.filter(d => !d.o).length;
const max = t => t.r ? Infinity : t.e.length;
const el = (t, i) => i < t.e.length ? t.e[i].t : t.r;
const literal = v => typeof v === "bigint" ? String(v) : typeof v === "number" ? Number.isInteger(v) ? v + ".0" : String(v) : v instanceof Dec ? v.text : v === undefined ? "undefined" : JSON.stringify(v);
const paren = t => t.k === "fn" ? "(" + show(t) + ")" : show(t);
const show = t => t.k === "fn" ? "() => " + show(t.r) : t.k === "un" ? t.m.map(paren).join(" | ") : t.k === "rec" ? "{ " + [...Object.entries(t.f).map(([p, d]) => nameOf(p) + (d.o ? "?" : "") + ": " + showProperty(d)), ...t.i ? ["[key: string]: " + show(t.i)] : []].join("; ") + " }" : t.k === "tup" ? isArr(t) ? "(" + show(t.r) + ")[]" : "[" + [...t.e.map(d => d.o ? "(" + show(d.t) + ")?" : paren(d.t)), ...t.r ? ["...(" + show(t.r) + ")[]"] : []].join(", ") + "]" : t.k === "lit" ? literal(t.v) : t.k === "big" ? "bigint" : t.k === "str" ? "string" : t.k === "num" ? "double" : t.k === "dec" ? "decimal" : t.k === "nul" ? "null" : "undefined";
// TypeScript rejects a conversion to a record whose properties are all optional if the source has none of them.
const weak = (a, b) => Object.keys(a.f).length > 0 && Object.keys(b.f).length > 0 && !b.i && Object.entries(b.f).every(([p, d]) => d.o && !a.f[p]);
// TypeScript takes an optional element to be `undefined` where the target has a rest element.
const leElements = (a, b) => [...a.e, ...b.e, 0].every((_, i) => !el(a, i) || !el(b, i) || le(a.e[i]?.o && !b.e[i] ? un([a.e[i].t, { k: "und" }]) : el(a, i), el(b, i)));
const le = (a, b) => mem(a).every(x => mem(b).some(y => leP(x, y)));
const leP = (a, b) =>
    a.k === "rec" && b.k === "rec" && a.i && !b.i && Object.keys(b.f).some(p => !a.f[p]) ? false : a.k === "lit" && (isBase(b, a) || typeof a.v === "bigint" && (b.k === "num" || b.k === "lit" && Number(a.v) === b.v) || b.k === "dec" && isNumber(a)) ? true : a.k !== b.k ? false : a.k === "fn" ? le(a.r, b.r) : a.k === "lit" ? a.v === b.v : a.k === "tup" ? min(a) >= min(b) && max(a) <= max(b) && leElements(a, b) : a.k !== "rec" ? true : !weak(a, b) &&
        Object.entries(b.f).every(([p, d]) => {
            const s = a.f[p] ?? (a.i && { o: true, t: a.i });
            return s ? (d.o || !s.o) && le(accepted(s.t, d), d.t) : d.o;
        }) && (!b.i || [...Object.entries(a.f).filter(([p]) => !b.f[p]).map(([, d]) => d.t), ...a.i ? [a.i] : []].every(t => le(accepted(t, { o: true, t: b.i }), b.i)));
const legal = t => t.k === "un" ? t.m.every((q, i) => legal(q) && !t.m.slice(0, i).some(p => (p.k === "rec" || p.k === "tup" || p.k === "fn" || isDouble(p) && !isDouble(q) || p.k === "dec") && leP(q, p))) : t.k === "fn" ? legal(t.r) : t.k === "rec" ? Object.values(t.f).every(d => legal(d.t) && (!t.i || !d.o && le(d.t, t.i))) && (!t.i || legal(t.i)) : t.k === "tup" ? t.e.every(d => legal(d.t)) && (!t.r || legal(t.r)) : true;
const plain = d => {
    if (functions && d > -2 && !rnd(2)) return { k: "fn", r: type(d - 1) };
    const r = rnd(10);
    if (d <= 0 || r < 3) return r < 2 ? { k: "lit", v: pick(lits) } : { k: pick(["str", "str", "num", "num", "big", "und", "dec"]) };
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
        const i = type(d - 1), f = {};
        for (const p of ["p", "q"]) if (!rnd(3)) f[p] = property(false, pick([i, ...mem(i)]));
        return { k: "rec", f, i };
    }
    const f = {};
    for (const p of ["p", "q", "r"]) if (rnd(3)) f[p] = property(rnd(2) === 0, type(d - 1));
    return { k: "rec", f };
};
const type = d => {
    const n = pick([1, 1, 2, 2, 3]);
    return un(Array.from({ length: n }, () => d > 1 ? (rnd(3) ? rec(d) : tup(d)) : plain(d)));
};
// A target derived from the source: drop properties, make them optional, widen, reorder, turn a record into a dictionary,
// or a dictionary into a record of its known keys.
const relax = t =>
    t.k === "un" ? un(t.m.map(relax))
        : t.k === "rec" && !t.i && Object.values(t.f).some(d => mem(d.t).length) && !rnd(5) ? { k: "rec", f: Object.fromEntries(Object.entries(t.f).filter(([, d]) => !d.o && !rnd(3))), i: relax(un(Object.values(t.f).map(d => d.t))) } : t.k === "rec" && t.i && !rnd(4) ? { k: "rec", f: Object.fromEntries(Object.entries(t.f).filter(() => rnd(4)).map(([p, d]) => [p, property(rnd(4) === 0, d.t)])) } : t.k === "rec" ? { k: "rec", i: t.i && (rnd(2) ? relax(t.i) : t.i), f: Object.fromEntries(Object.entries(t.f).filter(() => rnd(3)).map(([p, d]) => [p, property(d.o || !t.i && rnd(4) === 0, rnd(3) ? relax(d.t) : d.t)])) } : t.k === "tup" ? { k: "tup", e: t.e.map((d, i) => ({ o: d.o || t.e.slice(i).every(d => d.o), t: rnd(3) ? relax(d.t) : d.t })), r: t.r && relax(t.r) } : t.k === "fn" ? { k: "fn", r: relax(t.r) } : t.k === "lit" && typeof t.v !== "string" && rnd(2) ? pick([{ k: "num" }, { k: "lit", v: Number(t.v) }, { k: typeof t.v === "bigint" ? "big" : "num" }]) : t;
const shuffle = t => t.k === "un" ? { k: "un", m: t.m.map(x => [rnd(1000), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]) } : t;
const value = t => {
    const p = pick(mem(t));
    switch (p.k) {
        case "lit":
            return p.v;
        case "str":
            return pick(["a", "b", "c", "z"]);
        case "num":
            return pick([1, 2]);
        case "big":
            return pick([1n, 2n, 3n]);
        case "dec":
            return new Dec(pick(["1", "1.5", "2"]));
        case "nul":
            return null;
        case "und":
            return undefined;
        case "fn":
            return { fn: p, v: value(p.r) };
        case "tup":
            return Array.from({ length: Math.min(max(p), min(p) + rnd(3)) }, (_, i) => value(el(p, i)));
    }
    const o = {};
    for (const [n, d] of Object.entries(p.f)) if (!d.o || mem(d.t).length && rnd(2)) o[n] = value(d.t);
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
        case "big":
            return typeof v === "bigint";
        case "dec":
            return v instanceof Dec;
        case "nul":
            return v === null;
        case "und":
            return v === undefined;
        case "fn":
            return typeof v === "object" && v?.fn !== undefined && canon(v.fn) === canon(p);
        case "tup":
            return Array.isArray(v) && v.length >= min(p) && v.length <= max(p) && v.every((e, i) => bel(e, el(p, i)));
    }
    return typeof v === "object" && v !== null && !v.fn && !(v instanceof Dec) && !Array.isArray(v) && Object.keys(v).every(n => (p.f[n] || p.i) && bel(v[n], p.f[n]?.t ?? p.i)) && Object.entries(p.f).every(([n, d]) => d.o || Object.hasOwn(v, n));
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
    if (Q.k === "fn") return { fn: Q, v: conv(v.v, P.r, Q.r) };
    if (Q.k === "tup") return v.map((e, i) => conv(e, el(P, i), el(Q, i)));
    if (isDouble(Q)) return Number(v);
    if (Q.k === "dec" && !(v instanceof Dec)) return new Dec(String(v));
    if (Q.k !== "rec") return v;
    return Object.fromEntries(Object.entries(v).filter(([n, x]) => (Q.f[n] || Q.i) && !(x === undefined && !hasUndefined(Q.f[n]?.t ?? Q.i))).map(([n, x]) => [n, conv(x, P.f[n]?.t ?? P.i, Q.f[n]?.t ?? Q.i)]));
};
// Whether some value could lose a property, going by the types. Undefined if a member has to be split.
const drops = (S, T) => {
    // Labels may have to change.
    if (functions) return undefined;
    const all = mem(S).map(P => {
        const Q = mem(T).find(q => leP(P, q));
        if (!Q) return undefined;
        if (P.k === "tup") return any([...P.e, ...Q.e, 0].map((_, i) => el(P, i) && el(Q, i) && drops(el(P, i), el(Q, i))));
        if (P.k !== "rec") return isDouble(Q) && !isDouble(P) || Q.k === "dec" && P.k !== "dec";
        if (P.i && !Q.i || !Q.i && Object.keys(P.f).some(n => !Q.f[n])) return true;
        if ([...Object.keys(P.f), ...Object.keys(Q.f)].some(n => hasUndefined(P.f[n]?.t ?? P.i ?? { k: "un", m: [] }) && !hasUndefined(Q.f[n]?.t ?? Q.i)) || P.i && hasUndefined(P.i) && !hasUndefined(Q.i)) return true;
        return any([...new Set([...Object.keys(P.f), ...Object.keys(Q.f)])].filter(n => P.f[n] || P.i).map(n => drops(P.f[n]?.t ?? P.i, Q.f[n]?.t ?? Q.i)).concat(P.i ? drops(P.i, Q.i) : false));
    });
    return any(all);
};
const any = results => results.includes(true) ? true : results.includes(undefined) ? undefined : false;
// Emits constants for a value of a member of the type, so that each part has exactly the type of its member.
const lines = [];
const build = t => {
    const p = pick(mem(t)), name = "x" + lines.length;
    lines.push("");
    const add = (v, text) => (lines[+name.slice(1)] = `const ${name}: ${show(p)} = ${text};`, order.push(+name.slice(1)), { v, name, t: p });
    if (p.k === "fn") {
        const b = build(p.r);
        return add({ fn: p, v: b.v }, `() => ${b.name}`);
    }
    if (p.k === "tup") {
        const bs = Array.from({ length: Math.min(max(p), min(p) + rnd(3)) }, (_, i) => build(el(p, i)));
        const elements = "[" + bs.map(b => b.name).join(", ") + "]";
        if (!isArr(p)) return add(bs.map(b => b.v), elements);
        // An array literal could have fewer members in its type, but a tuple keeps the type of each element.
        const all = add(bs.map(b => b.v), "");
        lines[+name.slice(1)] = `const ${name}_: [${bs.map(b => paren(b.t)).join(", ")}] = ${elements}; const ${name}: ${show(p)} = ${name}_;`;
        return all;
    }
    if (p.k === "rec") {
        const bs = Object.entries(p.f).filter(([, d]) => !d.o || mem(d.t).length && rnd(2)).map(([n, d]) => [n, build(d.t)]);
        if (p.i) { for (const n of ["p", "q", "s"]) if (!p.f[n] && !rnd(3)) bs.push([n, build(p.i)]); }
        return add(Object.fromEntries(bs.map(([n, b]) => [n, b.v])), "{ " + bs.map(([n, b]) => n + ": " + b.name).join(", ") + " }");
    }
    const v = value(p);
    return add(v, literal(v));
};
const order = [];
const cases = [];
while (cases.length < +N) {
    const S = type(1 + rnd(2));
    if (!legal(S)) continue;
    let T = shuffle(relax(S));
    if (rnd(3) === 0) T = un([T, relax(S)]);
    if (!legal(T) || canon(S) === canon(T) || !rnd(4) && !mem(S).some(p => p.k === "rec" || p.k === "tup")) continue;
    const c = [S, T];
    if (functions) {
        c.U = shuffle(relax(T));
        if (!legal(c.U)) continue;
        lines.length = order.length = 0;
        c.values = Array.from({ length: 5 }, () => build(S));
        const i = cases.length;
        c.lines = order.map(n => lines[n].replace(/\bx(?=\d)/g, `x${i}_`)).join(" ");
        c.names = c.values.map(b => b.name.replace("x", `x${i}_`));
    }
    cases.push(c);
}
const dir = join(mkdtempSync(join(tmpdir(), "ts-static-")), "/");
process.on("exit", () => rmSync(dir, { recursive: true }));
writeFileSync(dir + "package.json", '{"type":"module"}');
let live = cases.map((_, i) => i), codes = {}, examples = {};
for (let round = 0;; round++) {
    writeFileSync(
        dir + "t.ts",
        live.map(i => {
            const c = cases[i], S = show(c[0]), T = show(c[1]);
            const text = `export const c${i} = (v: ${S}): ${paren(c[1])} => v;`;
            return functions ? `${text} export const d${i} = (v: ${T}): ${paren(c.U)} => v; ${c.lines} ${c.names.map((name, n) => `export const s${i}_${n}: ${S} = ${name};`).join(" ")}` : text;
        }).join("\n") + "\n",
    );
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
const { toDecimal } = await import(dir + "o/ts-static-runtime.mjs");
const real = v => v instanceof Dec ? toDecimal(v.text) : Array.isArray(v) ? v.map(real) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([n, x]) => [n, real(x)])) : v;
let checked = 0, wrong = 0, unchanged = 0;
const j = v => JSON.stringify(v, (k, x) => typeof x === "function" ? { "()": x() } : x?.fn ? { "()": x.v } : typeof x === "bigint" ? x + "n" : x instanceof Dec ? { dec: x.text } : x?.constructor?.name === "decimal" ? { dec: String(x) } : x === undefined ? "__u" : x && typeof x === "object" && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort()) : x);
for (const i of live) {
    if (drops(...cases[i]) === false) {
        unchanged++;
        if (js["c" + i].toString() !== "(v) => v" && wrong++ < 4) console.log("WRONG", show(cases[i][0]), "\n  =>", show(cases[i][1]), "\n  drops nothing but is converted");
    }
    for (let n = 0; n < (functions ? 5 : 12); n++) {
        const [S, T] = cases[i], U = cases[i].U, v = functions ? cases[i].values[n].v : value(S);
        let e, a;
        try {
            const result = conv(v, S, T);
            e = j(functions ? [result, conv(result, T, U)] : result);
        }
        catch (x) {
            e = "model: " + x.message;
        }
        try {
            const result = js["c" + i](functions ? js[`s${i}_${n}`] : rename(real(v), inheritedNames));
            a = j(functions ? [result, js["d" + i](result)] : rename(result, originalNames));
        }
        catch (x) {
            a = "threw " + x.message;
        }
        checked++;
        if (a !== e && wrong++ < 4) console.log("WRONG", show(S), "\n  =>", show(T), ...functions ? ["\n  =>", show(U)] : [], "\n  value", j(v), "\n  expected", e, "\n  actual  ", a);
    }
}
if (wrong) process.exitCode = 1;
console.log({ seed: seed0, cases: cases.length, accepted: live.length, checked, unchanged, wrong, codes });
for (const c of Object.keys(examples)) for (const i of (examples[c] ?? []).slice(0, 3)) console.log(c, show(cases[i][0]), "  =>  ", show(cases[i][1]));
