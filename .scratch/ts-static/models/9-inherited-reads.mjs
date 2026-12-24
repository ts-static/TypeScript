// Compares reads of properties that JavaScript objects inherit, such as `constructor`, with the same reads of properties
// that have ordinary names. Both must give the same result, also if a property is missing.
// Covers accesses by a name, a key and in optional chains, patterns with default values, computed keys, rest elements and
// parameters, and generic functions, for records, dictionaries, arrays and unions. The value of a function isn't covered.
// Usage: node 9-inherited-reads.mjs <tsc binary> [seed] [cases]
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
const [, , binary, seed0 = "1", N = "1000"] = process.argv;
if (!binary) throw new Error("Usage: node 9-inherited-reads.mjs <tsc binary> [seed] [cases]");
let seed = +seed0 * 100003;
const rnd = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const int = n => Math.floor(rnd() * n), pick = a => a[int(a.length)];
const names = ["p1_", "p2_", "p3_", "p4_"];
const inherited = { p1_: "constructor", p2_: "__proto__", p3_: "toString", p4_: "valueOf" };
const type = d => {
    const r = rnd();
    if (d <= 0 || r < 0.15) return { k: "string" };
    if (r < 0.35) return { k: "dict", t: type(d - 1) };
    if (r < 0.5) return { k: "array", t: type(d - 1) };
    const rec = tag => ({ k: "rec", tag, ps: names.filter(() => rnd() < 0.6).map(n => [n, type(d - 1), rnd() < 0.6]) });
    // The members of a union have a property that tells them apart.
    return r < 0.62 ? { k: "union", ts: [rec("a"), rec("b")] } : rec();
};
const show = t => t.k === "string" ? "string" : t.k === "dict" ? `{ [key: string]: ${show(t.t)}; }` : t.k === "array" ? `(${show(t.t)})[]` : t.k === "union" ? t.ts.map(show).join(" | ") : `{ ${t.tag ? `tag: "${t.tag}"; ` : ""}${t.ps.map(([n, p, o]) => `${n}${o ? "?" : ""}: ${show(p)};`).join(" ")} }`;
const value = t => {
    switch (t.k) {
        case "string":
            return JSON.stringify(pick(["x", "y", "z"]));
        case "dict":
            return `{ ${names.filter(() => rnd() < 0.4).map(n => `${n}: ${value(t.t)}`).join(", ")} }`;
        case "array":
            return `[${Array.from({ length: int(3) }, () => value(t.t)).join(", ")}]`;
        case "union":
            return value(pick(t.ts));
    }
    return `{ ${[...(t.tag ? [`tag: "${t.tag}"`] : []), ...t.ps.filter(p => !p[2] || rnd() < 0.5).map(([n, p]) => `${n}: ${value(p)}`)].join(", ")} }`;
};
// The properties that can be read from every member, with whether they can be missing.
const properties = t => t.k === "dict" ? names.map(n => [n, t.t, true]) : t.k === "rec" ? t.ps : t.k === "union" ? t.ts[0].ps.filter(([n]) => t.ts[1].ps.some(p => p[0] === n)).map(([n, , o]) => [n, undefined, o || t.ts[1].ps.find(p => p[0] === n)[2]]) : [];
let count = 0;
// Returns a pattern, and adds the variables that it declares.
const pattern = (t, variables) => {
    const variable = () => (variables.push("v" + count++), variables.at(-1));
    if (t.k === "array") {
        const elements = Array.from({ length: 1 + int(2) }, () => element(t.t, true, variables));
        if (rnd() < 0.3) elements.push("..." + (rnd() < 0.5 ? variable() : pattern(t, variables)));
        return `[${elements.join(", ")}]`;
    }
    const ps = properties(t).filter(() => rnd() < 0.7);
    const elements = ps.map(([n, p, o]) => `${t.k === "dict" && rnd() < 0.2 ? `[key("${n}")]` : n}: ${p ? element(p, o, variables) : variable()}`);
    if (t.k === "rec" && rnd() < 0.3) elements.push("..." + variable());
    return elements.length ? `{ ${elements.join(", ")} }` : variable();
};
const element = (t, optional, variables) => {
    if (t.k === "string" || rnd() < 0.3) return (variables.push("v" + count++), variables.at(-1)) + (optional && rnd() < 0.5 ? ` = ${value(t)}` : "");
    return pattern(t, variables) + (optional ? ` = ${value(t)}` : "");
};
const access = (t, text, optional) => {
    const ps = t.k === "array" ? [["0", t.t, true]] : properties(t);
    if (!ps.length || text !== "v" && rnd() < 0.25) return text;
    const [n, p, o] = pick(ps);
    const key = t.k === "array" ? "[0]" : t.k === "dict" && rnd() < 0.5 ? `[key("${n}")]` : rnd() < 0.5 ? `["${n}"]` : undefined;
    const next = text + (optional ? "?." : key ? "" : ".") + (key ?? n);
    return p ? access(p, next, optional || o) : next;
};
const cases = [];
while (cases.length < +N) {
    const t = type(3), T = show(t), variables = [], id = "f" + cases.length;
    if (t.k === "string") continue;
    const generic = t.k !== "array" && rnd() < 0.25;
    const head = generic ? `<T extends ${T}>` : "", P = generic ? "T" : T, q = rnd();
    let text;
    if (q < 0.45) text = `${head}(v: ${P}) => ${access(t, "v", false)}`;
    else {
        const p = pattern(t, variables);
        const result = `[${variables.join(", ")}] as const`;
        text = q < 0.6 ? `${head}(${p}: ${P}) => (${result})` : q < 0.75 ? `${head}(vs: (${P})[]) => { for (const ${p} of vs) return ${result}; return undefined; }` : `${head}(v: ${P}) => { const ${p} = v; return ${result}; }`;
    }
    const inArray = text.includes("(vs: ");
    const values = Array.from({ length: 6 }, () => inArray ? `[${value(t)}]` : value(t));
    cases.push(`export const ${id} = ${text}; export const r${cases.length} = () => [${values.map(v => `${id}(${v})`).join(", ")}] as const;`);
}
const dir = mkdtempSync(join(tmpdir(), "ts-static-"));
process.on("exit", () => rmSync(dir, { recursive: true }));
writeFileSync(join(dir, "package.json"), '{ "type": "module" }');
const rename = text => text.replace(/\bp\d_(?=\W)/g, n => inherited[n]);
let live = cases.map((_, i) => i);
const codes = {}, examples = {};
for (let changed = true; changed;) {
    writeFileSync(join(dir, "ordinary.ts"), "const key = (k: string): string => k;\n" + live.map(i => cases[i]).join("\n"));
    writeFileSync(join(dir, "inherited.ts"), "const key = (k: string): string => k;\n" + live.map(i => rename(cases[i])).join("\n"));
    const bad = new Set();
    for (const file of ["ordinary", "inherited"]) {
        const r = spawnSync(resolve(binary), ["--static", "--module", "esnext", "--target", "esnext", "--pretty", "false", "--outDir", join(dir, "out"), join(dir, file + ".ts")], { encoding: "utf8", maxBuffer: 1 << 28 });
        if (/panic|goroutine/.test(r.stdout + r.stderr)) throw new Error((r.stderr + r.stdout).slice(0, 3000));
        for (const m of r.stdout.matchAll(/\((\d+),\d+\): error (TS\d+): (.*)/g)) {
            const i = live[m[1] - 2];
            const code = file + " " + m[2];
            if (!bad.has(i)) {
                codes[code] = (codes[code] ?? 0) + 1;
                examples[code] ??= cases[i] + "\n    " + m[3];
            }
            bad.add(i);
        }
    }
    changed = bad.size > 0;
    live = live.filter(i => !bad.has(i));
}
const ordinary = await import(join(dir, "out/ordinary.js")), other = await import(join(dir, "out/inherited.js"));
const text = v => typeof v === "function" ? "function" : v === undefined ? "undefined" : typeof v === "string" ? JSON.stringify(v) : Array.isArray(v) ? `[${v.map(text)}]` : `${Object.getPrototypeOf(v) === Object.prototype ? "" : "(no prototype)"}{${Object.keys(v).map(n => `${n}:${text(v[n])}`).sort()}}`;
const run = (module, i) => {
    try {
        return text(module["r" + i]());
    }
    catch (e) {
        return "threw " + e.message;
    }
};
let wrong = 0, missing = 0;
for (const i of live) {
    const expected = rename(run(ordinary, i)), actual = run(other, i);
    if (expected.includes("undefined")) missing++;
    // The renamed properties are in another order.
    const sorted = s => [...s].sort().join("");
    if (sorted(expected) !== sorted(actual) && wrong++ < 4) console.log("WRONG", rename(cases[i]), "\n  expected", expected, "\n  actual  ", actual);
}
if (wrong) process.exitCode = 1;
console.log({ seed: seed0, cases: cases.length, accepted: live.length, missing, wrong, codes });
for (const [code, example] of Object.entries(examples)) console.log(code, example);
