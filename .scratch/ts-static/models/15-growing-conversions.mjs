// The compiler itself: compares the conversions that it emits between types that contain ever larger versions of themselves, such as
// `type A0<S, T> = { v: S; n?: A0<T[], S> }`, with a model that converts each value by the types that are written out for it.
// Where every level needs other code, the compiler reports error 18200. It also counts how many of these errors are for a
// conversion that changes no value, which should compile.
// Usage: node 15-growing-conversions.mjs <tsc> [seed] [number of rounds with 40 conversions each] [generic]
import { spawn } from "node:child_process";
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
import { pathToFileURL } from "node:url";

const [binary, seedArgument = "1", rounds = "10", mode] = process.argv.slice(2);
if (!binary) throw new Error("Usage: node 15-growing-conversions.mjs <tsc> [seed] [rounds] [generic]");
let state = 0;
function random(n) {
    state = state + 0x6d2b79f5 >>> 0;
    let t = Math.imul(state ^ state >>> 15, state | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) % n;
}
const pick = list => list[random(list.length)];
const CONVERSIONS = 40, VALUES = 12, LEVELS = 12;

const parameter = i => ({ kind: "parameter", i }), base = name => ({ kind: "base", name }), array = element => ({ kind: "array", element });
const record = properties => ({ kind: "record", properties }), union = members => ({ kind: "union", members });
const reference = (name, args) => ({ kind: "reference", name, args }), dictionary = value => ({ kind: "dictionary", value });
const tuple = elements => ({ kind: "tuple", elements }), S = parameter(0), T = parameter(1);

function print(t) {
    switch (t.kind) {
        case "parameter":
            return "ST"[t.i];
        case "base":
            return t.name;
        case "array":
            return `(${print(t.element)})[]`;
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

let declarations, steps, ownArgument;
const WIDER = { "'a'": ["string"], "3": ["bigint", "double"] };
const unfold = t => t.kind === "reference" ? fill(declarations[t.name], t.args) : t;
const members = t => t.kind === "union" ? t.members.flatMap(members) : [t];
const all = conditions => {
    for (const condition of conditions) {
        const result = condition();
        if (!result) return result;
    }
    return true;
};
/** Whether no difference is found within some levels. With `unchanged`, a difference is also whatever would change a value. */
function converts(s, t, levels, unchanged = false) {
    if (--steps < 0) return null;
    if (levels === 0) return true;
    s = unfold(s);
    t = unfold(t);
    if (s.kind === "union") return all(members(s).map(member => () => converts(member, t, levels, unchanged)));
    if (t.kind === "union") {
        for (const member of members(t)) {
            const result = converts(s, member, levels);
            if (result !== false) return result && unchanged ? converts(s, member, levels, true) : result;
        }
        return false;
    }
    if (t.kind === "array" && s.kind === "tuple") return all(s.elements.map(element => () => converts(element, t.element, levels - 1, unchanged)));
    if (t.kind === "dictionary" && s.kind === "record") return all(Object.values(s.properties).map(p => () => converts(p.type, t.value, levels - 1, unchanged)));
    if (s.kind !== t.kind) return false;
    switch (s.kind) {
        case "base":
            return s.name === t.name || !!WIDER[s.name]?.includes(t.name) && !(unchanged && t.name === "double");
        case "array":
            return converts(s.element, t.element, levels - 1, unchanged);
        case "dictionary":
            return converts(s.value, t.value, levels - 1, unchanged);
        case "tuple":
            return s.elements.length === t.elements.length && all(s.elements.map((element, i) => () => converts(element, t.elements[i], levels - 1, unchanged)));
        case "record":
            if (unchanged && Object.keys(s.properties).some(name => !t.properties[name])) return false;
            return all(
                Object.entries(t.properties).map(([name, p]) => () => {
                    const own = s.properties[name];
                    return own ? (p.optional || !own.optional) && converts(own.type, p.type, levels - 1, unchanged) : p.optional === true;
                }),
            );
    }
}
/** Whether two types are identical within some levels. */
const isSame = (s, t, levels) => {
    s = unfold(s);
    t = unfold(t);
    if (s.kind !== t.kind) return false;
    if (levels === 0) return true;
    if (s.kind === "base") return s.name === t.name;
    if (s.kind === "union") return s.members.length === t.members.length && s.members.every((m, i) => isSame(m, t.members[i], levels));
    if (s.kind === "array") return isSame(s.element, t.element, levels - 1);
    if (s.kind === "dictionary") return isSame(s.value, t.value, levels - 1);
    if (s.kind === "tuple") return s.elements.length === t.elements.length && s.elements.every((e, i) => isSame(e, t.elements[i], levels - 1));
    const names = Object.keys(s.properties);
    return names.length === Object.keys(t.properties).length && names.every(name => {
        const p = s.properties[name], q = t.properties[name];
        return q && !p.optional === !q.optional && isSame(p.type, q.type, levels - 1);
    });
};
/** The member that takes a type: the type itself if it is one, and otherwise the first that it converts to. */
const first = (s, t) => {
    const all = members(unfold(t));
    steps = 100_000;
    return all.find(member => isSame(s, member, 6)) ?? all.find(member => converts(s, member, LEVELS));
};
/** The pairs of types whose values meet if a type converts to two others at once. */
const partsOf = (s, targets) => {
    if (s.kind === "base" || targets.some(t => t.kind === "base")) return [];
    const at = (t, key) => t.kind === "array" ? t.element : t.kind === "dictionary" ? t.value : t.kind === "tuple" ? t.elements[key] : t.properties[key]?.type;
    const keys = s.kind === "array" || s.kind === "dictionary" ? [undefined] : Object.keys(s.kind === "tuple" ? s.elements : s.properties);
    return keys.map(key => [at(s, key), ...targets.map(t => at(t, key))]);
};
/** Whether a value loses something in the type `a` that it keeps in the type `b`. */
const loses = (s, a, b, levels) => {
    s = unfold(s);
    if (levels === 0) return false;
    if (s.kind === "union") return s.members.some(m => loses(m, a, b, levels));
    a = first(s, a);
    b = first(s, b);
    return !!a && !!b && partsOf(s, [unfold(a), unfold(b)]).some(([part, inA, inB]) => inB && (!inA || loses(part, inA, inB, levels - 1)));
};
/** Whether a conversion chooses a member although a later one would keep something that is lost, which is error 18299 or 18300. */
const hasLoss = (s, t, levels) => {
    s = unfold(s);
    if (levels === 0) return false;
    if (s.kind === "union") return s.members.some(m => hasLoss(m, t, levels));
    const all = members(unfold(t)), chosen = first(s, t);
    if (!chosen || isSame(s, chosen, 6)) return false;
    steps = 100_000;
    if (all.slice(all.indexOf(chosen) + 1).some(later => converts(s, later, LEVELS) && loses(s, chosen, later, 5))) return true;
    return partsOf(s, [unfold(chosen)]).some(([part, target]) => target && hasLoss(part, target, levels - 1));
};

/** A value of a type, with the type of the member that it belongs to in each union. */
function value(t, depth) {
    t = unfold(t);
    if (t.kind === "union") return value(depth > 5 && t.members[0].name === "null" ? t.members[0] : pick(members(t)), depth);
    const parts = f => ({ type: t, parts: f() });
    switch (t.kind) {
        case "base":
            if (t.name === "S") return { type: t, plain: plain(value(ownArgument, depth)) };
            return { type: t, plain: { "'a'": "a", "3": 3n, "string": pick(["a", "b"]), "bigint": pick([3n, 4n]), "double": 1.5, "null": null }[t.name] };
        case "array":
            return parts(() => Array.from({ length: random(depth > 3 ? 2 : 3) }, () => value(t.element, depth + 1)));
        case "tuple":
            return parts(() => t.elements.map(element => value(element, depth + 1)));
        case "dictionary":
            return parts(() => Object.fromEntries(["x", "y"].slice(random(3)).map(name => [name, value(t.value, depth + 1)])));
        case "record":
            return parts(() => Object.fromEntries(Object.entries(t.properties).filter(([, p]) => !p.optional || depth < 6 && random(4)).map(([name, p]) => [name, value(p.type, depth + 1)])));
    }
}
const plain = v => "plain" in v ? v.plain : Array.isArray(v.parts) ? v.parts.map(plain) : Object.fromEntries(Object.entries(v.parts).map(([name, part]) => [name, plain(part)]));
/** Converts a value, from which the type of its member says everything. */
function convert(v, target) {
    const t = unfold(first(v.type, target));
    if ("plain" in v) return t.name === "double" && typeof v.plain === "bigint" ? Number(v.plain) : v.plain;
    if (Array.isArray(v.parts)) return v.parts.map((part, i) => convert(part, t.kind === "tuple" ? t.elements[i] : t.element));
    return Object.fromEntries(Object.entries(v.parts).filter(([name]) => t.kind === "dictionary" || t.properties[name]).map(([name, part]) => [name, convert(part, t.kind === "dictionary" ? t.value : t.properties[name].type)]));
}
const show = v => JSON.stringify(v, (_, x) => typeof x === "bigint" ? `${x}n` : x && typeof x === "object" && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => a < b ? -1 : 1)) : x);

const leaf = () => pick([S, S, T, T, base("string"), base("bigint"), base("'a'"), base("3")]);
const wrap = t =>
    pick([
        () => t,
        () => array(t),
        () => record({ i: { type: t } }),
        () => dictionary(t),
        () => tuple([t, leaf()]),
        () => union([base("null"), record({ i: { type: t } })]),
        () => union([base("null"), t]),
        () => record({ i: { type: t }, j: { type: t } }),
    ])();
const widen = t => t.kind === "base" && WIDER[t.name]?.length && random(2) ? base(pick(WIDER[t.name])) : t;
/** A type that is similar, and often one to which the other converts. */
function change(t) {
    if (!random(12)) return union([record({ i: { type: base("'a'") } }), t]);
    if (!random(12)) return wrap(leaf());
    if (t.kind === "record" && t.properties.j && random(2)) return record({ i: t.properties.i });
    return t.kind === "parameter" ? t : t.kind === "base" ? widen(t) : map(t, change);
}

function conversion(i) {
    const [a, b] = [`A${i}`, `B${i}`];
    const same = () => pick([[S, T], [T, S]]);
    const nested = () => random(3) ? pick([[wrap(S), T], [wrap(S), wrap(T)], [wrap(T), S]]) : same();
    const source = { v: { type: wrap(leaf()) }, n: { optional: true, type: reference(a, nested()) } };
    if (random(2)) source.w = { type: wrap(leaf()), optional: !random(3) };
    const target = {};
    for (const [name, p] of Object.entries(source)) {
        if (name !== "n" && !random(5)) continue;
        const type = name === "n" ? reference(b, random(8) ? p.type.args : nested()) : change(p.type);
        target[name] = { optional: p.optional || !random(8), type };
    }
    if (!random(4)) pick([source, target]).n.type.args = [S, T];
    if (!random(6)) {
        // The type is a member of a union instead of the property.
        source.n.type = union([base("null"), source.n.type]);
        target.n.type = union([base("null"), target.n.type]);
    }
    declarations[a] = record(source);
    declarations[b] = record(target);
    const argument = () => pick([base("'a'"), base("3"), base("string"), record({ i: { type: base("'a'") } }), record({ i: { type: base("'a'") }, j: { type: base("3") } }), tuple([]), union([base("null"), base("string")])]);
    const args = [argument(), argument()];
    const wider = t => t.kind === "tuple" ? pick([t, array(base("string"))]) : fill(change(t), args);
    if (mode !== "generic") return { source: reference(a, args), target: reference(b, args.map(wider)) };
    // The conversion is in a function that has a type parameter `S`, whose values stay as they are.
    const own = base("S");
    return { source: reference(a, [own, args[1]]), target: reference(b, [own, wider(args[1])]), argument: args[0] };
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

const count = { conversions: 0, errors: 0, strict: 0, changing: 0, values: 0 };
const differences = [];
async function run(round) {
    state = Math.imul(Number(seedArgument) * 1000 + round + 1, 0x9e3779b1) >>> 0;
    declarations = {};
    const conversions = [];
    for (let i = 0; conversions.length < CONVERSIONS; i++) {
        const c = conversion(i);
        steps = 100_000;
        if (converts(c.source, c.target, LEVELS)) {
            ownArgument = c.argument;
            conversions.push({ ...c, i, values: Array.from({ length: VALUES }, () => value(c.source, 0)) });
        }
    }
    const lines = conversions.flatMap(({ source, target, argument, i }, k) => [
        `type A${i}<S, T> = ${print(declarations[`A${i}`])}; type B${i}<S, T> = ${print(declarations[`B${i}`])};`,
        mode === "generic"
            ? `const g${k} = <S>(x: ${print(source)}): ${print(target)} => x; export const f${k} = (x: ${print(reference(source.name, [argument, source.args[1]]))}) => g${k}<${print(argument)}>(x);`
            : `export const f${k} = (x: ${print(source)}): ${print(target)} => x;`,
    ]);
    const started = performance.now();
    const dir = mkdtempSync(join(tmpdir(), "ts-static-model-"));
    writeFileSync(join(dir, "package.json"), `{ "type": "module" }`);
    writeFileSync(join(dir, "a.ts"), lines.join("\n") + "\n");
    const { stdout, stderr } = await start(["--static", "--noEmitOnError", "false", "--pretty", "false", "--module", "esnext", "--target", "esnext", "a.ts"], dir);
    if (process.env.TIMES) console.log(`round ${round}: compiler ${Math.round(performance.now() - started)} ms`);
    if (stderr) throw new Error(stderr.slice(0, 2000));
    if (/^error/m.test(stdout)) differences.push(`Round ${round}: ${stdout.match(/^error.*/m)[0]}`);
    const codes = new Map();
    for (const [, line, code] of stdout.matchAll(/^a\.ts\((\d+),\d+\): error TS(\d+)/gm)) codes.set(Math.ceil(line / 2) - 1, code);
    const functions = await import(pathToFileURL(join(dir, "a.js")));
    rmSync(dir, { recursive: true });
    conversions.forEach(({ source, target, values }, k) => {
        const program = `${lines[2 * k]}\n${lines[2 * k + 1]}`;
        count.conversions++;
        const code = codes.get(k);
        if (code) {
            count.errors++;
            // With type parameters, a conversion that depends on them can also be an error.
            const isLoss = ["18299", "18300"].includes(code);
            if (isLoss && !hasLoss(source, target, 6)) differences.push(`${program}\n    is error ${code}, but no later member keeps more`);
            if (!isLoss && !["18200", "18199", "18219"].includes(code) && mode !== "generic") differences.push(`${program}\n    is error ${code}`);
            steps = 100_000;
            if (converts(source, target, LEVELS, true)) {
                count.strict++;
                if (process.env.STRICT) console.log(`${program}\n    is error ${code}`);
            }
            return;
        }
        // A generic function doesn't know what a type argument has.
        if (mode !== "generic" && hasLoss(source, target, 4)) differences.push(`${program}\n    is no error, but a later member keeps more`);
        let changes = false;
        for (const v of values) {
            count.values++;
            const input = plain(v), expected = show(convert(v, target)), actual = show(functions[`f${k}`](input));
            changes ||= show(input) !== expected;
            if (actual !== expected) {
                differences.push(`${program}\n    ${show(input)}\n    becomes ${actual}\n    instead of ${expected}`);
                break;
            }
        }
        if (changes) count.changing++;
    });
}
for (let round = 0; round < Number(rounds); round++) await run(round);
console.log(`${count.conversions} conversions with ${count.values} values: ${count.changing} change some value, ${count.errors} errors, of which ${count.strict} for conversions that change nothing, ${differences.length} differences`);
if (differences.length) {
    console.log(differences.sort((a, b) => a.length - b.length).slice(0, 5).join("\n"));
    process.exit(1);
}
