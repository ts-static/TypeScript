// The compiler itself: compares whether it accepts a type argument for a constraint with whether the two types differ
// somewhere when they are written out. The types contain themselves, often with other type arguments, so that many of them
// grow without end: `type A0<S, T> = { v: S; n?: B0<T[], S> }`. It also checks whether a union of the two types is an error, because
// one converts to the other, which comes first. There, the answer "no" allows something.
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
let declarations, steps, isConversion, isIdentity;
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
    if (isIdentity) {
        const parts = t => t.kind === "tuple" ? t.elements.length : t.kind === "record" ? Object.entries(t.properties).map(([name, p]) => name + (p.optional ? "?" : "")).sort().join() : t.members?.length;
        if (s.kind !== t.kind || s.kind === "base" && s.name !== t.name || parts(s) !== parts(t)) return false;
        if (s.kind === "union") return all(s.members.map((member, i) => () => converts(member, t.members[i], levels)));
    }
    if (s.kind === "union") return all(s.members.map(member => () => converts(member, t, levels)));
    if (t.kind === "union") {
        for (const member of t.members) {
            const result = converts(s, member, levels);
            if (result !== false) return result;
        }
        return false;
    }
    // A record converts to a dictionary, but it isn't a type argument for one.
    if (isConversion && t.kind === "dictionary" && s.kind === "record") return all(Object.values(s.properties).map(p => () => converts(p.type, t.value, levels)));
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
            return s.elements.length === t.elements.length && all(s.elements.map((element, i) => () => converts(element, t.elements[i], levels)));
        case "record":
            return all(
                Object.entries(t.properties).map(([name, p]) => () => {
                    const own = s.properties[name];
                    return own ? (p.optional || !own.optional) && converts(own.type, p.type, levels) : p.optional === true;
                }),
            );
    }
}

/** A record is accepted for a dictionary below the first levels, see ticket 132. Nothing else is wrong with these types. */
function isOnlyRecordForDictionary(source, target) {
    steps = 100_000;
    isConversion = true;
    return converts(source, target, LEVELS) === true;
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
    // Many types grow in two places.
    if (random(2)) source.m = { optional: true, type: reference(pick([a, b]), random(2) ? nested() : same()) };
    const target = {};
    for (const [name, p] of Object.entries(source)) {
        if (name !== "n" && !random(5)) continue;
        const type = p.type.kind === "reference" ? reference(pick([a, b, b, b]), random(8) ? p.type.args : nested()) : change(p.type);
        target[name] = { optional: p.optional, type };
    }
    // Often, one of the types stays the same on each level.
    if (!source.m && !random(5)) pick([source, target]).n.type.args = [S, T];
    declarations[a] = record(source);
    declarations[b] = record(target);
    const argument = () => pick([base("'a'"), base("3"), base("string"), record({ p: { type: base("'a'") } }), tuple([])]);
    const args = [argument(), argument()];
    // An empty array converts to every array, so only one of the types has to grow.
    const wider = random(6) ? t => t.kind === "tuple" ? pick([t, array(base("string"))]) : t.kind === "record" ? record({ p: { type: widen(t.properties.p.type) } }) : widen(t) : argument;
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

const count = { pairs: 0, accepted: 0, undecided: 0, tooDeep: 0, unknown: 0, known: 0 };
const differences = [];
async function run(round) {
    // The rounds run at the same time, so each has its own random numbers and declarations.
    state = Math.imul(Number(seedArgument) * 1000 + round + 1, 0x9e3779b1) >>> 0;
    declarations = {};
    const pairs = Array.from({ length: PAIRS }, (_, i) => pair(i));
    const lines = pairs.flatMap(({ source, target }, i) => [
        `type A${i}<S, T> = ${print(declarations[`A${i}`])}; type B${i}<S, T> = ${print(declarations[`B${i}`])}; type C${i}<X extends ${print(target)}> = [X];`,
        `type R${i} = C${i}<${print(source)}>;`,
        `type U${i} = ${print(target)} | ${print(source)};`,
    ]);
    const dir = mkdtempSync(join(tmpdir(), "ts-static-model-"));
    writeFileSync(join(dir, "a.ts"), lines.join("\n") + "\nexport {};\n");
    const own = declarations;
    const { stdout, stderr } = await start(["--static", "--noEmit", "--pretty", "false", "--module", "esnext", "--target", "esnext", "a.ts"], dir);
    declarations = own;
    rmSync(dir, { recursive: true });
    if (stderr) throw new Error(stderr.slice(0, 2000));
    const codes = new Map(), unionCodes = new Map(), others = [];
    for (const [, line, code] of stdout.matchAll(/^a\.ts\((\d+),\d+\): error TS(\d+)/gm)) {
        if (line % 3 === 2 && ["2344", "18267", "2589"].includes(code)) codes.set((line - 2) / 3, code);
        else if (line % 3 === 0 && ["18219", "18220", "18285", "2589"].includes(code)) unionCodes.set(line / 3 - 1, code);
        else others.push(`${lines[line - 1]}\n    error ${code}`);
    }
    if (others.length || /^error/m.test(stdout)) throw new Error(`Unexpected errors:\n${others.slice(0, 3).join("\n") || stdout.slice(0, 1000)}`);
    pairs.forEach(({ source, target }, i) => {
        const compare = (code, isConversion_, line) => {
            steps = 100_000;
            isConversion = isConversion_;
            const expected = converts(source, target, LEVELS);
            const isUndecided = ["18267", "18285", "2589"].includes(code);
            if (isUndecided) count.undecided++;
            if (code === "2589") count.tooDeep++;
            if (expected === null) count.unknown++;
            // These errors are never wrong, although they should be rare.
            else if (isUndecided || expected === (isConversion ? !!code : !code)) return;
            else if (!isConversion && !code && isOnlyRecordForDictionary(source, target)) count.known++;
            else differences.push(`${lines[3 * i]}\n${lines[line]}\n    ${code ? `is error ${code}` : "is accepted"}, but the types ${expected ? "don't differ" : "differ"}`);
        };
        count.pairs++;
        if (!codes.has(i)) count.accepted++;
        compare(codes.get(i), false, 3 * i + 1);
        // Identical types can be written twice.
        steps = 100_000;
        isIdentity = true;
        const isIdentical = converts(source, target, LEVELS);
        isIdentity = false;
        if (!isIdentical) compare(unionCodes.get(i), true, 3 * i + 2);
    });
}
let next = 0;
await Promise.all(Array.from({ length: Math.max(1, Math.floor(availableParallelism() / 3)) }, async () => {
    while (next < Number(rounds)) await run(next++);
}));
console.log(`${count.pairs} pairs: ${count.accepted} accepted, ${count.undecided} undecided (${count.tooDeep} with error 2589), ${count.unknown} too large to write out, ${count.known} known from ticket 132, ${differences.length} differences`);
if (differences.length) {
    console.log(differences.sort((a, b) => a.length - b.length).slice(0, 5).join("\n"));
    process.exit(1);
}
