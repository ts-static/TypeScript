// The compiler itself: compares whether it accepts a type argument for a constraint with whether the two types differ
// somewhere when they are written out. The types contain themselves, often with other type arguments, so that many of them
// grow without end: `type A0<S, T> = { v: S; n?: B0<T[], S> }`.
// Usage: node 14-recursive-constraints.mjs <tsc> [seed] [number of rounds with 40 pairs each]
import { spawn } from "node:child_process";
import {
    mkdtempSync,
    rmSync,
    writeFileSync,
} from "node:fs";
import {
    availableParallelism,
    tmpdir,
} from "node:os";
import {
    join,
    resolve,
} from "node:path";

const [binary, seedArgument = "1", rounds = "10"] = process.argv.slice(2);
if (!binary) throw new Error("Usage: node 14-recursive-constraints.mjs <tsc> [seed] [rounds]");
// The seed is mixed, because runs with neighbouring seeds would otherwise be alike.
let state = Math.imul(Number(seedArgument) + 1, 0x9e3779b1) >>> 0;
function random(n) {
    state = state + 0x6d2b79f5 >>> 0;
    let t = Math.imul(state ^ state >>> 15, state | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) % n;
}
const pick = list => list[random(list.length)];
const PAIRS = 40, LEVELS = 16;

const parameter = i => ({ kind: "parameter", i }), base = name => ({ kind: "base", name }), array = element => ({ kind: "array", element });
const fn = (from, to) => ({ kind: "function", from, to }), record = properties => ({ kind: "record", properties });
const reference = (name, args) => ({ kind: "reference", name, args }), union = members => ({ kind: "union", members });
const dictionary = value => ({ kind: "dictionary", value }), tuple = elements => ({ kind: "tuple", elements });

function print(t) {
    switch (t.kind) {
        case "parameter":
            return "ST"[t.i];
        case "base":
            return t.name;
        case "array":
            return `(${print(t.element)})[]`;
        case "function":
            return `((x: ${print(t.from)}) => ${print(t.to)})`;
        case "reference":
            return `${t.name}<${t.args.map(print).join(", ")}>`;
        case "union":
            return `(${t.members.map(print).join(" | ")})`;
        case "dictionary":
            return `{ [key: string]: ${print(t.value)} }`;
        case "tuple":
            return `[${t.elements.map(print).join(", ")}]`;
        case "record":
            return `{ ${Object.entries(t.properties).map(([name, p]) => `${name}${p.optional ? "?" : ""}: ${print(p.type)}`).join("; ")} }`;
    }
}

/** Replaces the parts of a type. */
function map(t, f) {
    switch (t.kind) {
        case "array":
            return array(f(t.element));
        case "function":
            return fn(f(t.from), f(t.to));
        case "reference":
            return reference(t.name, t.args.map(f));
        case "union":
            return union(t.members.map(f));
        case "dictionary":
            return dictionary(f(t.value));
        case "tuple":
            return tuple(t.elements.map(f));
        case "record":
            return record(Object.fromEntries(Object.entries(t.properties).map(([name, p]) => [name, { ...p, type: f(p.type) }])));
        default:
            return t;
    }
}
const fill = (t, args) => t.kind === "parameter" ? args[t.i] : map(t, part => fill(part, args));

const WIDER = { "'a'": "string", "3": "bigint" };
let declarations, steps;
/** Whether no difference is found within some levels. Returns null if this takes too long. */
function converts(s, t, levels) {
    if (--steps < 0) return null;
    if (levels === 0) return true;
    if (s.kind === "reference") return converts(fill(declarations[s.name], s.args), t, levels - 1);
    if (t.kind === "reference") return converts(s, fill(declarations[t.name], t.args), levels - 1);
    const all = conditions => {
        for (const condition of conditions) {
            const result = condition();
            if (!result) return result;
        }
        return true;
    };
    if (s.kind === "union") return all(s.members.map(member => () => converts(member, t, levels)));
    if (t.kind === "union") {
        for (const member of t.members) {
            const result = converts(s, member, levels);
            if (result !== false) return result;
        }
        return false;
    }
    if (t.kind === "dictionary" && s.kind === "record") return all(Object.values(s.properties).map(p => () => converts(p.type, t.value, levels)));
    if (t.kind === "array" && s.kind === "tuple") return all(s.elements.map(element => () => converts(element, t.element, levels)));
    if (s.kind !== t.kind) return false;
    switch (s.kind) {
        case "base":
            return s.name === t.name || WIDER[s.name] === t.name;
        case "array":
            return converts(s.element, t.element, levels);
        case "function":
            return all([() => converts(t.from, s.from, levels), () => converts(s.to, t.to, levels)]);
        case "dictionary":
            return converts(s.value, t.value, levels);
        case "tuple":
            return all(s.elements.map((element, i) => () => converts(element, t.elements[i], levels)));
        case "record":
            return all(
                Object.entries(t.properties).map(([name, p]) => () => {
                    const own = s.properties[name];
                    return own ? (p.optional || !own.optional) && converts(own.type, p.type, levels) : p.optional === true;
                }),
            );
    }
}

const S = parameter(0), T = parameter(1);
const leaf = () => pick([S, S, T, base("string"), base("bigint"), base("'a'")]);
const wrap = t =>
    pick([
        () => t,
        () => array(t),
        () => record({ i: { type: t } }),
        () => fn(t, base("string")),
        () => fn(base("string"), t),
        () => fn(fn(t, base("bigint")), base("bigint")),
        () => dictionary(t),
        () => tuple([t, leaf()]),
        // Only `null` is a member of its own, so that no value could belong to two members.
        () => union([base("null"), record({ i: { type: t } })]),
    ])();
const widen = t => t.kind === "base" && WIDER[t.name] && random(2) ? base(WIDER[t.name]) : t;
/** A type that is similar, and often one to which the other converts. */
const change = t => random(8) ? widen(t) : wrap(leaf());

function pair(i) {
    const [a, b] = [`A${i}`, `B${i}`];
    const same = () => pick([[S, T], [T, S]]);
    const nested = () => random(3) ? pick([[wrap(S), T], [wrap(S), wrap(T)], [wrap(T), S]]) : same();
    const source = { v: { type: wrap(leaf()) }, n: { optional: true, type: reference(pick([a, a, b]), nested()) } };
    if (random(2)) source.w = { type: wrap(leaf()) };
    // Types that grow in two places take the compiler seconds each, see ticket 73.
    if (source.n.type.args.every(t => t.kind === "parameter")) source.m = { optional: true, type: reference(pick([a, b]), same()) };
    const target = {};
    for (const [name, p] of Object.entries(source)) {
        if (name !== "n" && !random(5)) continue;
        const type = p.type.kind === "reference" ? reference(pick([a, b, b, b]), random(8) ? p.type.args : name === "n" && !source.m ? nested() : same()) : change(p.type);
        target[name] = { optional: p.optional, type };
    }
    declarations[a] = record(source);
    declarations[b] = record(target);
    const argument = () => pick([base("'a'"), base("3"), base("string"), record({ p: { type: base("'a'") } })]);
    const args = [argument(), argument()];
    const wider = random(6) ? t => t.kind === "record" ? record({ p: { type: widen(t.properties.p.type) } }) : widen(t) : argument;
    return { source: reference(a, args), target: reference(random(3) ? b : a, args.map(wider)) };
}

/** Runs the compiler in a directory. */
function start(args, cwd) {
    return new Promise((done, fail) => {
        const child = spawn(resolve(binary), args, { cwd, stdio: ["ignore", "pipe", "pipe"] });
        let stdout = "", stderr = "";
        child.stdout.setEncoding("utf8").on("data", text => stdout += text);
        child.stderr.setEncoding("utf8").on("data", text => stderr += text);
        child.on("error", fail);
        child.on("close", () => done({ stdout, stderr }));
    });
}

const count = { pairs: 0, accepted: 0, undecided: 0, unknown: 0 };
const differences = [];
async function run(round) {
    // The rounds run at the same time, so each has its own random numbers and declarations.
    state = Math.imul(Number(seedArgument) * 1000 + round + 1, 0x9e3779b1) >>> 0;
    declarations = {};
    const pairs = Array.from({ length: PAIRS }, (_, i) => pair(i));
    const lines = pairs.flatMap(({ source, target }, i) => [
        `type A${i}<S, T> = ${print(declarations[`A${i}`])}; type B${i}<S, T> = ${print(declarations[`B${i}`])}; type C${i}<X extends ${print(target)}> = [X];`,
        `type R${i} = C${i}<${print(source)}>;`,
    ]);
    const dir = mkdtempSync(join(tmpdir(), "ts-static-model-"));
    writeFileSync(join(dir, "a.ts"), lines.join("\n") + "\nexport {};\n");
    const own = declarations;
    const { stdout, stderr } = await start(["--static", "--noEmit", "--pretty", "false", "--module", "esnext", "--target", "esnext", "a.ts"], dir);
    declarations = own;
    rmSync(dir, { recursive: true });
    if (stderr) throw new Error(stderr.slice(0, 2000));
    const codes = new Map(), others = [];
    for (const [, line, code] of stdout.matchAll(/^a\.ts\((\d+),\d+\): error TS(\d+)/gm)) {
        if (line % 2 === 0 && ["2344", "18267", "2589"].includes(code)) codes.set(line / 2 - 1, code);
        else others.push(`${lines[line - 1]}\n    error ${code}`);
    }
    if (others.length || /^error/m.test(stdout)) throw new Error(`Unexpected errors:\n${others.slice(0, 3).join("\n") || stdout.slice(0, 1000)}`);
    pairs.forEach(({ source, target }, i) => {
        steps = 100_000;
        const expected = converts(source, target, LEVELS), code = codes.get(i);
        count.pairs++;
        if (!code) count.accepted++;
        const isUndecided = code === "18267" || code === "2589";
        if (isUndecided) count.undecided++;
        if (expected === null) count.unknown++;
        // These errors are never wrong, although they should be rare.
        else if (!isUndecided && expected !== !code) differences.push(`${lines[2 * i]}\n${lines[2 * i + 1]}\n    ${code ? "is an error, but there is no difference" : "is accepted, but the types differ"}`);
    });
}
let next = 0;
await Promise.all(Array.from({ length: Math.max(1, Math.floor(availableParallelism() / 3)) }, async () => {
    while (next < Number(rounds)) await run(next++);
}));
console.log(`${count.pairs} pairs: ${count.accepted} accepted, ${count.undecided} undecided, ${count.unknown} too large to write out, ${differences.length} differences`);
if (differences.length) {
    console.log(differences.sort((a, b) => a.length - b.length).slice(0, 5).join("\n"));
    process.exit(1);
}
