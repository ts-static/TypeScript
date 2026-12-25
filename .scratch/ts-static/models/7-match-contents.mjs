// Compares the handlers that the compiler chooses in `match` with a model of "Fit" in docs/ts-static/type-theory.md.
// Random values of a random type are matched against variations of that type, and the result must be exactly a value of the
// handler's type, made of parts of the value. If a handler is reported as never reached, no value may reach it.
// With "generic", the type of the value is a type parameter, with or without a constraint, or contains one. The result must
// be the same. It also checks that `Unmatched<S, Q>` contains every value of S that doesn't fit Q.
// Covers records, dictionaries, arrays, tuples, primitives and two recursive types. Not covered: functions, `bigint`
// literals, and which member of a handler's union a value becomes.
// Usage: node 7-match-contents.mjs <tsc binary> [seed] [rounds of 150 programs] [generic|inherited]
// With "inherited", the properties have names such as `constructor`, which JavaScript objects inherit.
// The binary is built with: go -C tsc build -o <tsc binary> ./cmd/tsc
import { spawnSync } from "node:child_process";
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
import { inspect } from "node:util";
const [, , binary, seed0 = "1", rounds0 = "20", mode] = process.argv;
if (!binary) throw new Error("Usage: node 7-match-contents.mjs <tsc binary> [seed] [rounds] [generic|inherited]");
const generic = mode === "generic";
// With "inherited", the compiled code has names that JavaScript objects inherit.
const inheritedNames = mode === "inherited" ? { x: "constructor", y: "__proto__", z: "toString", w: "valueOf" } : {};
const originalNames = Object.fromEntries(Object.entries(inheritedNames).map(([n, inherited]) => [inherited, n]));
const nameOf = n => inheritedNames[n] ?? n;
const rename = (v, names) => Array.isArray(v) ? v.map(e => rename(e, names)) : v && Object.getPrototypeOf(v) === Object.prototype ? Object.fromEntries(Object.entries(v).map(([n, e]) => [Object.hasOwn(names, n) ? names[n] : n, rename(e, names)])) : v;
const tsc = resolve(binary), rounds = +rounds0, N = 150;
const dir = mkdtempSync(join(tmpdir(), "match-contents-"));
process.on("exit", () => rmSync(dir, { recursive: true }));
writeFileSync(join(dir, "package.json"), '{ "type": "module" }');
let seed = +seed0 * 100003;
const rnd = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const int = n => Math.floor(rnd() * n), pick = a => a[int(a.length)];
const L = v => ({ k: "lit", v });
const prims = [{ k: "string" }, { k: "double" }, { k: "bigint" }, { k: "null" }, L("a"), L("b"), L(1.5), L(true), { k: "boolean" }];
const named = {};
named.Json = { k: "union", ts: [{ k: "string" }, { k: "double" }, { k: "null" }, { k: "array", t: { k: "ref", n: "Json" } }, { k: "dict", t: { k: "ref", n: "Json" }, ps: [] }] };
named.Tree = { k: "rec", ps: [["x", { k: "double" }, false], ["y", { k: "array", t: { k: "ref", n: "Tree" } }, true]] };
named.Chain = { k: "rec", ps: [["x", { k: "union", ts: [{ k: "null" }, { k: "ref", n: "Chain" }] }, false], ["y", { k: "union", ts: [{ k: "string" }, { k: "double" }] }, true]] };
const names = ["x", "y", "z"];
// A dictionary, sometimes with known keys. Their types are the one of the entries or a member of it.
const dict = t => ({ k: "dict", t, ps: ["x", "z"].filter(() => rnd() < 0.25).map(n => [n, t.k === "union" && rnd() < 0.7 ? pick(t.ts) : t, false]) });
function type(d, inUnion) {
    const r = rnd();
    if (!inUnion && r < 0.4) {
        const n = 2 + int(2), ts = [];
        for (let i = 0; i < n; i++) ts.push(type(d, true));
        return { k: "union", ts };
    }
    if (d <= 0 || rnd() < 0.3) return pick(prims);
    const q = rnd();
    if (q < 0.55) {
        const ps = [];
        for (const n of names) {
            if (rnd() < 0.55) {
                let t = type(d - 1);
                if (rnd() < 0.12) t = { k: "union", ts: [t, { k: "undefined" }] };
                ps.push([n, t, rnd() < 0.3]);
            }
        }
        return { k: "rec", ps };
    }
    if (q < 0.7) return { k: "array", t: type(d - 1) };
    if (q < 0.85) {
        const es = [], n = int(3);
        let opt = false;
        for (let i = 0; i < n; i++) {
            opt ||= rnd() < 0.2;
            es.push([type(d - 1), opt]);
        }
        return { k: "tuple", es, rest: rnd() < 0.4 ? type(d - 1) : undefined };
    }
    if (q < 0.93) return dict(type(d - 1));
    return { k: "ref", n: pick(Object.keys(named)) };
}
// The part of a type that is written as T.
let hole;
const show = t => {
    if (t === hole) return "T";
    switch (t.k) {
        case "lit":
            return typeof t.v === "string" ? JSON.stringify(t.v) : String(t.v);
        case "union":
            return t.ts.map(show).join(" | ");
        case "array":
            return `(${show(t.t)})[]`;
        case "rec":
            return `{ ${t.ps.map(([n, p, o]) => `${nameOf(n)}${o ? "?" : ""}: ${show(p)}`).join("; ")} }`;
        case "tuple":
            return `[${[...t.es.map(([e, o]) => `(${show(e)})${o ? "?" : ""}`), ...(t.rest ? [`...(${show(t.rest)})[]`] : [])].join(", ")}]`;
        case "dict":
            return `{ ${t.ps.map(([n, p]) => `${nameOf(n)}: ${show(p)}; `).join("")}[key: string]: ${show(t.t)} }`;
        case "ref":
            return t.n;
        default:
            return t.k;
    }
};
// All parts of a type, without those of named types.
const parts = t => [t, ...(t.k === "union" ? t.ts : t.k === "rec" ? t.ps.map(p => p[1]) : t.k === "tuple" ? [...t.es.map(e => e[0]), ...(t.rest ? [t.rest] : [])] : t.k === "array" ? [t.t] : t.k === "dict" ? [t.t, ...t.ps.map(p => p[1])] : []).flatMap(parts)];
// A constraint that a type satisfies.
const weaken = t => t.k === "union" ? { k: "union", ts: t.ts.map(weaken) } : t.k === "rec" ? { k: "rec", ps: t.ps.filter(() => rnd() < 0.6).map(([n, p, o]) => [n, weaken(p), o]) } : t.k === "array" ? { k: "array", t: weaken(t.t) } : t.k === "lit" && typeof t.v === "string" ? { k: "string" } : t;
function header(s) {
    if (!generic) return `(v: ${show(s)})`;
    const q = rnd();
    if (q < 0.3) return "<T>(v: T)";
    if (q < 0.6) return `<T extends ${show(weaken(s))}>(v: T)`;
    hole = pick(parts(s));
    const text = show(s);
    hole = undefined;
    return `<T>(v: ${text})`;
}
const literal = v => typeof v === "bigint" || typeof v === "number" && !Number.isInteger(v) ? String(v) : typeof v === "number" ? v + ".0" : v === undefined ? "undefined" : Array.isArray(v) ? `[${v.map(literal).join(", ")}]` : isRec(v) ? `{ ${Object.entries(v).map(([n, e]) => `${nameOf(n)}: ${literal(e)}`).join(", ")} }` : JSON.stringify(v);
function value(t, d = 4) {
    switch (t.k) {
        case "string":
            return pick(["a", "b", "c"]);
        case "double":
            return pick([1.5, 2, 0]);
        case "bigint":
            return pick([1n, 2n]);
        case "null":
            return null;
        case "undefined":
            return undefined;
        case "boolean":
            return rnd() < 0.5;
        case "lit":
            return t.v;
        case "union": {
            let ts = t.ts;
            if (d <= 0) ts = ts.filter(x => !["ref", "rec", "array", "dict", "tuple"].includes(x.k));
            return value(pick(ts.length ? ts : t.ts), d);
        }
        case "rec":
            // An optional property never contains `undefined`.
            return Object.fromEntries(t.ps.filter(p => !p[2] || d > 0 && rnd() < 0.6).map(([n, p, o]) => [n, value(p, d - 1), o]).filter(([, v, o]) => !o || v !== undefined));
        case "array":
            return d <= 0 ? [] : Array.from({ length: int(4) }, () => value(t.t, d - 1));
        case "tuple": {
            const a = [];
            for (const [e, o] of t.es) {
                if (o && rnd() < 0.5) return a;
                a.push(value(e, d - 1));
            }
            if (t.rest && d > 0) { for (let i = int(3); i--;) a.push(value(t.rest, d - 1)); }
            return a;
        }
        case "dict":
            return Object.fromEntries([...t.ps.map(([n, p]) => [n, value(p, d - 1)]), ...d <= 0 ? [] : ["x", "y", "w"].filter(n => !t.ps.some(p => p[0] === n) && rnd() < 0.5).map(n => [n, value(t.t, d - 1)])]);
        case "ref":
            return value(named[t.n], d);
    }
}
// By contents, or with `exact` whether a value belongs to the type.
const isRec = v => typeof v === "object" && v !== null && !Array.isArray(v);
function fits(v, t, exact) {
    const f = (v, t) => fits(v, t, exact);
    switch (t.k) {
        case "string":
            return typeof v === "string";
        case "double":
            return typeof v === "number";
        case "bigint":
            return typeof v === "bigint";
        case "boolean":
            return typeof v === "boolean";
        case "null":
            return v === null;
        case "undefined":
            return v === undefined;
        case "lit":
            return v === t.v;
        case "union":
            return t.ts.some(x => f(v, x));
        case "ref":
            return f(v, named[t.n]);
        case "array":
            return Array.isArray(v) && v.every(e => f(e, t.t));
        case "tuple": {
            const min = t.es.filter(e => !e[1]).length;
            return Array.isArray(v) && v.length >= min && (t.rest || v.length <= t.es.length) && v.every((e, i) => f(e, i < t.es.length ? t.es[i][0] : t.rest));
        }
        case "rec":
            if (!isRec(v)) return false;
            if (exact) return Object.keys(v).every(k => t.ps.some(p => p[0] === k)) && t.ps.every(([n, p, o]) => Object.hasOwn(v, n) ? !(o && v[n] === undefined) && f(v[n], p) : o);
            return t.ps.every(([n, p, o]) => v[n] === undefined && o || Object.hasOwn(v, n) && f(v[n], p));
        case "dict":
            return isRec(v) && t.ps.every(([n, p]) => Object.hasOwn(v, n) && f(v[n], p)) && Object.values(v).every(e => !exact && e === undefined || f(e, t.t));
    }
}
// Every part of the result must come from the value.
const part = (r, v) => Array.isArray(r) ? Array.isArray(v) && r.length === v.length && r.every((e, i) => part(e, v[i])) : isRec(r) ? isRec(v) && Object.keys(r).every(k => part(r[k], v[k])) : Object.is(r, v);
const stats = {};
const bump = k => stats[k] = (stats[k] ?? 0) + 1;
let bad = 0;
const report = (what, c, v, extra) => {
    if (bad++ < 12) console.log("BAD", what, "\n ", c.text, "\n  value", inspect(v, { depth: 9 }), extra === undefined ? "" : inspect(extra, { depth: 9 }));
};
for (let round = 0; round < rounds; round++) {
    let cases = [];
    for (let i = 0; i < N; i++) {
        const s = type(3), hs = [];
        for (let j = 1 + int(3); j--;) { // Often a variation of the type itself.
            const mutate = t => rnd() < 0.15 ? type(1) : t.k === "union" ? (rnd() < 0.5 ? mutate(pick(t.ts)) : { k: "union", ts: t.ts.map(mutate) }) : t.k === "string" && rnd() < 0.3 ? L("a") : t.k === "rec" ? { k: "rec", ps: t.ps.filter(() => rnd() < 0.8).map(([n, p, o]) => [n, mutate(p), rnd() < 0.2 ? !o : o]) } : t.k === "array" ? (rnd() < 0.3 ? { k: "tuple", es: rnd() < 0.5 ? [] : [[mutate(t.t), false]], rest: rnd() < 0.6 ? t.t : undefined } : { k: "array", t: mutate(t.t) }) : t.k === "tuple" ? { k: "tuple", es: t.es.map(([e, o]) => [mutate(e), o]), rest: t.rest && mutate(t.rest) } : t.k === "dict" ? (rnd() < 0.3 ? { k: "rec", ps: t.ps.map(([n, p]) => [n, p, rnd() < 0.3]) } : dict(mutate(t.t))) : t.k === "ref" && rnd() < 0.5 ? { k: "ref", n: pick(Object.keys(named)) } : t;
            hs.push(mutate(s));
        }
        cases.push({ s, hs, i, text: `export const f${i} = ${header(s)} => match(v, ${hs.map((h, j) => `(a: ${show(h)}) => ({ h${j}: a })`).join(", ")}, rest => ({ rest }));` });
    }
    const run = cs => {
        const head = Object.entries(named).map(([n, t]) => `export type ${n} = ${show(t)};`);
        writeFileSync(`${dir}/case.ts`, [...head, ...cs.map(c => c.text)].join("\n") + "\n");
        const r = spawnSync(tsc, ["--static", "--module", "esnext", "--target", "esnext", "--pretty", "false", `${dir}/case.ts`, "--outDir", `${dir}/out`], { encoding: "utf8" });
        if (/panic|goroutine/.test(r.stdout + r.stderr)) {
            console.log("CRASH", (r.stderr + r.stdout).slice(0, 3000));
            process.exit(1);
        }
        const errors = new Map();
        for (const m of r.stdout.matchAll(/case\.ts\((\d+),(\d+)\): error TS(\d+): (.*)/g)) {
            const c = cs[m[1] - 1 - head.length];
            if (!c) {
                console.log(m[0]);
                process.exit(1);
            }
            if (!errors.has(c)) errors.set(c, []);
            errors.get(c).push({ col: +m[2], code: +m[3], text: m[4] });
        }
        return errors;
    };
    const errors = run(cases);
    for (const [c, es] of errors) {
        for (const e of es) bump(e.code);
        const e = es.find(e => e.code === 18230 || e.code === 18231);
        if (e && !es.some(e => ![18230, 18231].includes(e.code))) {
            // The handler that is never reached.
            let pos = -1, index = 0;
            const starts = [];
            let at = c.text.indexOf("match(v, ") + 9;
            for (let j = 0; j < c.hs.length; j++) {
                starts.push(at + 1);
                at = c.text.indexOf(`({ h${j}: a })`, at) + `({ h${j}: a }), `.length;
            }
            starts.push(at + 1);
            const h = starts.findLastIndex(s => s <= e.col + 1);
            for (let n = 0; n < 60; n++) {
                const v = value(c.s);
                const first = c.hs.findIndex(h => fits(v, h));
                if ((first < 0 ? c.hs.length : first) === h) {
                    report(`error ${e.code} for handler ${h}`, c, v);
                    break;
                }
            }
        }
    }
    cases = cases.filter(c => !errors.has(c));
    if (!cases.length) continue;
    const again = run(cases);
    if (again.size) {
        console.log("errors in the second run", [...again.values()][0]);
        process.exit(1);
    }
    const code = await import(`${dir}/out/case.js?${round}`);
    for (const c of cases) {
        bump("ran");
        for (let n = 0; n < 40; n++) {
            const v = value(c.s);
            if (!fits(v, c.s, true)) throw new Error("model " + c.text + inspect(v));
            const first = c.hs.findIndex(h => fits(v, h));
            const expected = first < 0 ? "rest" : `h${first}`;
            let r;
            try {
                r = rename(code[`f${c.i}`](rename(v, inheritedNames)), originalNames);
            }
            catch (e) {
                report("throws " + e.message, c, v);
                break;
            }
            bump("values");
            bump("-> " + expected);
            if (r === undefined) {
                // Nothing in the program uses the function, and it needs a version for each T.
                bump("needs versions");
                break;
            }
            const got = Object.keys(r)[0];
            if (got !== expected) {
                report(`${got} instead of ${expected}`, c, v);
                break;
            }
            if (first >= 0 && !fits(r[got], c.hs[first], true)) {
                report("wrong type", c, v, r);
                break;
            }
            if (!part(r[got], v)) {
                report("not a part", c, v, r);
                break;
            }
            if (first < 0 && !fits(r.rest, c.s, true)) {
                report("rest changed", c, v, r);
                break;
            }
        }
    }
}
if (generic) {
    const cs = [];
    while (cs.length < rounds * N) {
        const s = type(2), q = rnd() < 0.7 ? pick(parts(s)) : type(1), v = value(s);
        if (!fits(v, q)) cs.push({ v, text: `export const u${cs.length}: Unmatched<${show(s)}, ${show(q)}> = ${literal(v)};` });
    }
    writeFileSync(`${dir}/unmatched.ts`, [...Object.entries(named).map(([n, t]) => `type ${n} = ${show(t)};`), ...cs.map(c => c.text)].join("\n") + "\n");
    const r = spawnSync(tsc, ["--static", "--noEmit", "--module", "esnext", "--target", "esnext", "--pretty", "false", `${dir}/unmatched.ts`], { encoding: "utf8", maxBuffer: 1 << 28 });
    stats.unmatched = cs.length;
    for (const m of r.stdout.matchAll(/unmatched\.ts\((\d+),\d+\): error TS(\d+): (.*)/g)) {
        const c = cs[m[1] - 1 - Object.keys(named).length];
        bump("unmatched " + m[2]);
        if (m[2] === "2322" || m[2] === "2375") report("not in Unmatched: " + m[3], c, c.v);
    }
}
console.log({ seed: seed0, ...stats, wrong: bad });
if (bad) process.exitCode = 1;
