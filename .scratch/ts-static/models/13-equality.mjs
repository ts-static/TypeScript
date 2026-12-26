// The compiler itself: compares the results of `===` with a model of its rules, for pairs of related types with literals, all
// types of numbers, records, dictionaries, arrays, tuples, classes and unions. Each pair is also compared in generic
// functions, where a type parameter stands for one side, for both, or for a part of one. They have to give the same result, also if
// the type argument contains literals. For unions of primitive types, it checks that the narrowed types contain the value, also if
// one of them is the constraint of a type parameter.
//
// It also checks which pairs of types are an error, in both directions: it searches for two equal values of the types. If it finds
// some, there must be no error, and `===` must give `true` for them. If it finds none, there must be an error. The same is done for
// a type parameter, whose type argument can have properties that its constraint doesn't declare.
//
//   node 13-equality.mjs <tsc> [seed] [rounds]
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
import { join } from "node:path";

const [compiler, firstSeed = "1", rounds = "20"] = process.argv.slice(2);
const casesPerRound = 120, valuesPerCase = 5;

// mulberry32
const createRandom = seed => {
    let state = seed;
    return n => {
        state = state + 0x6d2b79f5 | 0;
        let t = Math.imul(state ^ state >>> 15, 1 | state);
        t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
        return Math.floor(((t ^ t >>> 14) >>> 0) / 2 ** 32 * n);
    };
};

// A type is a list of members. A member is a literal, the name of a primitive type or class, or has parts.
const literals = [
    { lit: "bigint", n: 1 },
    { lit: "bigint", n: 2 },
    { lit: "double", n: 1 },
    { lit: "double", n: 2 },
    { lit: "double", n: 1.5 },
    { lit: "string", n: "a" },
    { lit: "string", n: "1" },
    { lit: "boolean", n: true },
];
const names = ["double", "bigint", "decimal", "string", "boolean", "null", "undefined", "Email", "Other"];
const textOfNumber = (kind, n) => kind === "double" && Number.isInteger(n) ? `${n}.0` : JSON.stringify(n);
const isNumber = m => ["double", "bigint", "decimal"].includes(m.lit ?? m.name);
const isObject = m => m.props !== undefined || m.item !== undefined || m.items !== undefined || m.values !== undefined || m.name === "Email" || m.name === "Other";
const show = type => type.map(member => type.length > 1 && member.item ? `(${showMember(member)})` : showMember(member)).join(" | ");
const showMember = m =>
    m.lit ? textOfNumber(m.lit, m.n)
        : m.name ? m.name
        : m.item ? `(${show(m.item)})[]`
        : m.items ? `[${m.items.map(show).join(", ")}]`
        : m.values ? `{ ${m.known.map(p => `${p.name}: ${show(p.type)}; `).join("")}[key: string]: ${show(m.values)} }`
        : `{ ${m.props.map(p => `${p.name}${p.optional ? "?" : ""}: ${show(p.type)}${p.optional ? " | undefined" : ""}`).join("; ")} }`;

const makeTypes = random => {
    const pick = list => list[random(list.length)];
    const makeMember = depth => {
        const kind = random(depth > 0 ? 10 : 6);
        if (kind < 3) return pick(literals);
        if (kind < 6) return { name: pick(names) };
        if (kind === 6) return { item: makeType(depth - 1) };
        if (kind === 7) return { items: Array.from({ length: 1 + random(2) }, () => makeType(depth - 1)) };
        if (kind === 8 && random(2)) return makeDictionary(makeType(depth - 1));
        return { props: ["k", "x", "y"].filter(() => random(2)).map(name => ({ name, optional: random(4) === 0, type: makeType(depth - 1) })) };
    };
    // Known keys have the type of the entries or a member of it.
    const makeDictionary = values => ({ values, known: ["k", "x"].filter(() => random(4) === 0).map(name => ({ name, type: random(2) ? values : [pick(values)] })) });
    // The compiler wants literals before the types that they convert to.
    const rank = m => m.lit === "bigint" ? 0 : m.lit ? 1 : 2;
    const normalize = members => {
        const seen = new Set();
        const bases = new Set(members.map(m => m.name));
        return members.filter(m => {
            const text = showMember(m);
            if (seen.has(text) || m.lit && bases.has(m.lit)) return false;
            seen.add(text);
            return true;
        }).sort((a, b) => rank(a) - rank(b));
    };
    const makeType = depth => normalize(Array.from({ length: 1 + (random(2) ? random(3) : 0) }, () => makeMember(depth)));
    const change = (type, depth) => {
        const members = type.filter(() => type.length === 1 || random(6)).map(m => {
            if (random(3) === 0 && isNumber(m)) return pick([...literals.filter(isNumber), { name: "double" }, { name: "bigint" }, { name: "decimal" }]);
            if (m.item) return random(8) ? { item: change(m.item, depth - 1) } : { items: [change(m.item, depth - 1)] };
            if (m.items) return { items: m.items.map(t => change(t, depth - 1)) };
            if (m.values) return makeDictionary(change(m.values, depth - 1));
            if (m.props) {
                const known = m.props.filter(p => !p.optional);
                if (m.props.length !== 0 && random(6) === 0) {
                    return { values: change(normalize(m.props.flatMap(p => p.type)), depth - 1), known: random(2) ? [] : known.filter(p => p.name !== "y").map(p => ({ name: p.name, type: p.type })) };
                }
                // A property that only one side declares can often be missing.
                const added = ["k", "x", "y"].filter(name => !m.props.some(p => p.name === name) && random(5) === 0).map(name => ({ name, optional: random(3) !== 0, type: makeType(0) }));
                return { props: [...added, ...m.props.filter(p => random(p.optional ? 4 : 12))].map(p => ({ ...p, optional: random(8) ? p.optional : !p.optional, type: change(p.type, depth - 1) })) };
            }
            return m;
        });
        if (random(4) === 0 || members.length === 0) members.push(makeMember(0));
        return normalize(members);
    };
    return { makeType, change };
};

const isKnown = (m, name) => m.known.some(p => p.name === name);

// A value knows its member. Its text gives it exactly this type.
const makeValue = (random, type) => {
    const index = random(type.length), m = type[index];
    const value = { m };
    const part = t => makeValue(random, t);
    if (m.lit) return { ...value, kind: m.lit, n: m.n, text: textOfNumber(m.lit, m.n) };
    switch (m.name) {
        case "double": {
            const n = [1, 2, 1.5, NaN][random(4)];
            return { ...value, kind: "double", n, text: Number.isNaN(n) ? "nan" : `double${String(n).replace(".", "_")}` };
        }
        case "bigint":
        case "decimal": {
            const n = 1 + random(2);
            return { ...value, kind: m.name, n, text: `${m.name}${n}` };
        }
        case "string": {
            const n = random(2);
            return { ...value, kind: "string", n: ["a", "1"][n], text: `text${n}` };
        }
        case "boolean": {
            const n = random(2) === 0;
            return { ...value, kind: "boolean", n, text: String(n) };
        }
        case "null":
        case "undefined":
            return { ...value, kind: m.name, n: m.name, text: m.name };
        case "Email":
        case "Other": {
            const n = 1 + random(2);
            return { ...value, kind: m.name, n, text: `new ${m.name}(double${n})` };
        }
    }
    if (m.item || m.items) {
        const items = m.items ? m.items.map(part) : Array.from({ length: random(3) }, () => part(m.item));
        return { ...value, kind: "array", items, text: `[${items.map(v => v.text).join(", ")}]` };
    }
    const entries = m.values ? ["k", "x", "z"].filter(name => isKnown(m, name) || random(2)).map(name => [name, part(typeOfPart(m, name))])
        : m.props.filter(p => !p.optional || random(2)).map(p => [p.name, part(p.type)]);
    return { ...value, kind: "record", entries: new Map(entries), text: `{ ${entries.map(([name, v]) => `${name}: ${v.text}`).join(", ")} }` };
};

const missing = { kind: "undefined", n: "undefined", m: { name: "undefined" } };
const undefinedType = [{ name: "undefined" }];
const typeOfPart = (member, key) => {
    if (member.item) return member.item;
    if (member.items) return member.items[key];
    if (member.values) return member.known.find(p => p.name === key)?.type ?? member.values;
    const prop = member.props.find(p => p.name === key);
    return prop === undefined ? undefinedType : prop.optional && !prop.type.some(m => m.name === "undefined") ? [...prop.type, ...undefinedType] : prop.type;
};

// Whether a number equals one of another type, because all its values of this JavaScript type come from literals.
const equalNumbers = (S, T, a, b) => {
    const key = type => type.filter(isNumber).map(showMember).sort().join();
    if (!a.m.lit || S.some(m => m.name === a.kind) || key(S) === key(T) || a.n !== b.n) return false;
    return a.kind === "bigint" && b.kind === "double" || (a.kind === "bigint" || a.kind === "double") && b.kind === "decimal";
};

const equal = (S, T, a, b, same = show(S) === show(T)) => {
    // Values that can both have either type are compared as values of one type.
    const has = (type, m) => type.some(other => showMember(other) === showMember(m));
    same ||= isObject(a.m) && isObject(b.m) && has(S, b.m) && has(T, a.m);
    if (a.kind !== b.kind) return !same && (equalNumbers(S, T, a, b) || equalNumbers(T, S, b, a));
    if (a.items) return a.items.length === b.items.length && a.items.every((v, i) => equal(typeOfPart(a.m, i), typeOfPart(b.m, i), v, b.items[i], same));
    if (a.entries) {
        return [...new Set([...a.entries.keys(), ...b.entries.keys()])].every(key => equal(typeOfPart(a.m, key), typeOfPart(b.m, key), a.entries.get(key) ?? missing, b.entries.get(key) ?? missing, same));
    }
    return a.n === b.n || Number.isNaN(a.n) && Number.isNaN(b.n);
};

// Whether a value fits several members of a union. The conversion decides which one it gets, so the model doesn't know its type.
const fits = (v, m) => {
    if (m.lit) return isNumber(m) ? isNumber({ lit: v.kind }) && v.n === m.n : v.kind === m.lit && v.n === m.n;
    if (m.name) return isNumber(m) ? isNumber({ lit: v.kind }) : v.kind === m.name;
    if (m.items || m.item) return v.kind === "array" && (m.item || v.items.length === m.items.length) && v.items.every((w, i) => typeOfPart(m, i).some(n => fits(w, n)));
    if (v.kind !== "record") return false;
    if (m.values) return m.known.every(p => v.entries.has(p.name)) && [...v.entries].every(([key, w]) => typeOfPart(m, key).some(n => fits(w, n)));
    return m.props.every(p => typeOfPart(m, p.name).some(n => fits(v.entries.get(p.name) ?? missing, n)));
};
const isAmbiguous = (v, type) =>
    (v.items || v.entries) && (type.filter(m => fits(v, m)).length > 1 ||
        (v.items ? v.items.some((w, i) => isAmbiguous(w, typeOfPart(v.m, i))) : [...v.entries].some(([key, w]) => isAmbiguous(w, typeOfPart(v.m, key)))));

// Searches for two equal values of these types. If the left type is a constraint, the left value can belong to any type that it
// allows, which is returned as `type`. If isConstraint is "literals", its numbers are literals.
const samples = {
    double: [1, 2, 1.5],
    bigint: [1, 2],
    decimal: [1, 2, 1.5],
    string: ["a", "1"],
    boolean: [true, false],
    null: ["null"],
    undefined: ["undefined"],
    Email: [1],
    Other: [1],
};
const textOfSample = (name, n) =>
    name === "string" ? `text${samples.string.indexOf(n)}`
        : name === "Email" || name === "Other" ? `new ${name}(double${n})`
        : ["double", "bigint", "decimal"].includes(name) ? `${name}${String(n).replace(".", "_")}`
        : String(n);
const samplesOf = m =>
    m.lit ? [{ m, kind: m.lit, n: m.n, text: textOfNumber(m.lit, m.n) }]
        : samples[m.name].map(n => ({ m, kind: m.name, n, text: textOfSample(m.name, n) }));
const unknownType = [{ name: "unknown" }];
const missingPart = { a: missing, b: missing, type: undefinedType };
const findEqual = (S, T, isConstraint) => {
    for (const a of S) {
        for (const b of T) {
            const found = findEqualMembers(a, b, isConstraint);
            if (found) return found;
        }
    }
    return undefined;
};
const findEqualMembers = (a, b, isConstraint) => {
    const isUnknown = a.name === "unknown";
    if (isUnknown && !isObject(b)) {
        const [w] = samplesOf(b);
        if (isConstraint === "literals" && ["bigint", "double", "decimal"].includes(w.kind)) {
            // `1` equals a `bigint`, `double` and `decimal`.
            const m = { lit: Number.isInteger(w.n) ? "bigint" : "double", n: w.n };
            return { a: samplesOf(m)[0], b: w, type: [m] };
        }
        // A `bigint` literal also equals the `double`.
        const name = w.kind === "bigint" && b.lit ? "double" : w.kind;
        return { a: { m: { name }, kind: name, n: w.n, text: textOfSample(name, w.n) }, b: w, type: [{ name }] };
    }
    if (isUnknown && b.name) {
        const [w] = samplesOf(b);
        return { a: w, b: w, type: [b] };
    }
    if ([a, b].some(m => m.lit || m.name && m.name !== "unknown")) {
        if (![a, b].every(m => m.lit || m.name)) return undefined;
        for (const v of samplesOf(a)) {
            const own = isConstraint === "literals" && ["bigint", "double"].includes(v.kind) ? { ...v, m: { lit: v.kind, n: v.n } } : v;
            for (const w of samplesOf(b)) if (equal([own.m], [b], own, w, false)) return { a: v, b: w, type: [own.m] };
        }
        return undefined;
    }
    const makeArray = items => ({ kind: "array", items, text: `[${items.map(v => v.text).join(", ")}]` });
    const isArray = m => m.items !== undefined || m.item !== undefined;
    if (isArray(b) && (isUnknown || isArray(a))) {
        if (a.items && b.items && a.items.length !== b.items.length) return undefined;
        const items = (a.items ?? b.items ?? []).map((_, i) => findEqual(isUnknown ? unknownType : typeOfPart(a, i), typeOfPart(b, i), isConstraint));
        if (items.includes(undefined)) return undefined;
        const type = items.some(v => !v.type) ? undefined : a.item && !b.items ? [a] : isUnknown && !b.items ? [b] : [{ items: items.map(v => v.type) }];
        return { a: { ...makeArray(items.map(v => v.a)), m: a }, b: { ...makeArray(items.map(v => v.b)), m: b }, type };
    }
    if (isArray(b) || isArray(a)) return undefined;
    const getPart = (m, key) => {
        if (m.name === "unknown") return [unknownType, true];
        if (m.values) return [typeOfPart(m, key), !isKnown(m, key)];
        const prop = m.props.find(p => p.name === key);
        return prop ? [typeOfPart(m, key), prop.optional] : isConstraint && m === a ? [unknownType, true] : [undefined, true];
    };
    const names = new Set([a, b].flatMap(m => (m.values ? m.known : m.props ?? []).map(p => p.name)));
    const parts = [];
    for (const key of names) {
        const [[S, isOptionalLeft], [T, isOptionalRight]] = [getPart(a, key), getPart(b, key)];
        if (isOptionalLeft && isOptionalRight) continue;
        const found = S && T && findEqual(S, T, isConstraint) ||
            // One value has the property, which is `undefined`, and the other one doesn't.
            isOptionalLeft && T.some(m => m.name === "undefined") && { ...missingPart, isMissingLeft: true } ||
            isOptionalRight && S.some(m => m.name === "undefined") && { ...missingPart, isMissingRight: true };
        if (!found) return undefined;
        parts.push([key, found]);
    }
    const makeRecord = entries => ({ kind: "record", entries: new Map(entries), text: `{ ${entries.map(([name, v]) => `${name}: ${v.text ?? "undefined"}`).join(", ")} }` });
    // The entries of a dictionary have to keep all of their properties.
    const entryTypes = new Map(parts.map(([, part]) => [show(part.type ?? []), part.type]));
    const type = a.values ? parts.length === 0 ? [a] : entryTypes.size === 1 && parts[0][1].type && [{ values: parts[0][1].type, known: a.known }] || undefined : parts.some(([, part]) => !part.type) ? undefined : [{
        props: [
            ...(a.props ?? []).filter(p => !parts.some(([name]) => p.name === name)),
            ...parts.filter(([, part]) => !part.isMissingLeft).map(([name, part]) => ({ name, optional: a.props?.find(p => p.name === name)?.optional ?? false, type: part.type })),
        ],
    }];
    return {
        a: { ...makeRecord(parts.filter(([, part]) => !part.isMissingLeft).map(([name, part]) => [name, part.a])), m: a },
        b: { ...makeRecord(parts.filter(([, part]) => !part.isMissingRight).map(([name, part]) => [name, part.b])), m: b },
        type,
    };
};
const isIn = (text, v) =>
    text.split(" | ").some(part =>
        part === v.kind || part === String(v.n) && v.kind !== "double" && v.kind !== "string" ||
        ["bigint", "double", "string", "boolean"].includes(v.kind) && part === textOfNumber(v.kind, v.n)
    );

const prelude = `class Email { constructor(public x: double) {} }
class Other { constructor(public x: double) {} }
const double1: double = 1.0; const double2: double = 2.0; const double1_5: double = 1.5; const nan: double = 0.0 / 0.0;
const bigint1: bigint = 1; const bigint2: bigint = 2; const decimal1: decimal = 1; const decimal2: decimal = 2; const decimal1_5: decimal = 1.5;
const text0: string = "a"; const text1: string = "1";
const same = <T extends Data>(v: T, w: T): boolean => v === w;
const sameOrMissing = <T extends Data>(v: T | undefined, w: T): boolean => v === w;
const both = <V extends Data, W extends Data>(v: V, w: W): boolean => v === w;
const parts = <V extends Data, W extends Data>(v: { p: V[] }, w: { p: W[] } | null): boolean => v === w;
`;

const run = (command, commandArguments) =>
    new Promise((resolve, reject) => {
        const child = spawn(command, commandArguments);
        let stdout = "", stderr = "";
        child.stdout.on("data", data => stdout += data);
        child.stderr.on("data", data => stderr += data);
        child.on("error", reject);
        child.on("close", status => resolve({ status, stdout, stderr }));
    });

const total = { cases: 0, unclear: 0, never: 0, values: 0, equal: 0, generic: 0, open: 0, constraints: 0, neverOfConstraint: 0, narrowed: 0, differences: 0 };
const report = (...values) => {
    if (++total.differences <= 10) console.log("Difference:", ...values);
};

const compile = async (directory, name, text) => {
    writeFileSync(join(directory, `${name}.ts`), text);
    writeFileSync(join(directory, `${name}.json`), JSON.stringify({ compilerOptions: { static: true, outDir: `out-${name}`, target: "esnext", module: "esnext" }, files: [`${name}.ts`] }));
    const { stdout, stderr } = await run(compiler, ["-p", join(directory, `${name}.json`), "--pretty", "false"]);
    if (/panic|goroutine/.test(stdout + stderr)) throw new Error((stdout + stderr).slice(0, 3000));
    const errors = new Map();
    for (const [, line, code, message] of stdout.matchAll(/^\S+\((\d+),\d+\): error TS(\d+): (.*)$/gm)) {
        errors.set(Number(line), [...errors.get(Number(line)) ?? [], { code, message }]);
    }
    return errors;
};

const runRound = async round => {
    const seed = Number(firstSeed) * 100_003 + round;
    const random = createRandom(seed);
    const { makeType, change } = makeTypes(random);
    const directory = mkdtempSync(join(tmpdir(), "equality-"));
    try {
        writeFileSync(join(directory, "package.json"), `{ "type": "module" }`);
        let cases = Array.from({ length: casesPerRound }, () => {
            const S = makeType(2), T = random(5) ? change(S, 2) : S;
            const pairs = Array.from({ length: valuesPerCase }, () => [makeValue(random, S), makeValue(random, T)])
                .filter(([a, b]) => !isAmbiguous(a, S) && !isAmbiguous(b, T));
            const found = findEqual(S, T, false);
            if (found && !isAmbiguous(found.a, S) && !isAmbiguous(found.b, T)) pairs.push([found.a, found.b]);
            return { S, T, pairs, canBeEqual: found !== undefined };
        }).filter(({ pairs }) => pairs.length !== 0);
        // A literal next to a type parameter, which can also be part of a record.
        const open = Array.from({ length: casesPerRound / 4 }, () => {
            const literal = literals.filter(isNumber)[random(5)];
            // In `1.0 | 1`, a `1` would become a `1.0`.
            const T = makeType(1).filter(m => !(m.lit === "bigint" && literal.lit === "double" && m.n === literal.n));
            const S = T.some(m => m.name === literal.lit || showMember(m) === showMember(literal)) ? T : [literal, ...T];
            const isPart = random(2) === 0;
            const pairs = Array.from({ length: valuesPerCase }, () => [makeValue(random, S), makeValue(random, T.length ? T : S)])
                .filter(([a, b]) => ![a, b].some(v => v.items || v.entries));
            return { S, T, pairs, literal, isPart };
        }).filter(({ T, pairs }) => T.length !== 0 && pairs.length !== 0);
        const start = prelude.split("\n").length;
        const write = cases =>
            prelude + cases.map(({ S, T, pairs }, i) => {
                const isSame = show(S) === show(T);
                const values = pairs.map(([a, b]) => `f${i}(${a.text}, ${b.text})${isSame ? `, same<S${i}>(${a.text}, ${b.text}), sameOrMissing<S${i}>(${a.text}, ${b.text})` : ""}`);
                return `type S${i} = ${show(S)}; type T${i} = ${show(T)};\nconst f${i} = (v: S${i}, w: T${i}): boolean => v === w;\nconsole.log(\`${i} ${"${" + values.join("},${").replaceAll(/\), same/g, ")},${same") + "}"}\`);\n`;
            }).join("");
        let errors = await compile(directory, "check", write(cases));
        const kept = [];
        cases.forEach((c, i) => {
            const at = line => errors.get(start + i * 3 + line) ?? [];
            // A union that isn't allowed, or a literal that the conversion doesn't accept
            if (at(0).length !== 0 || at(2).length !== 0) return;
            total.cases++;
            const [error] = at(1);
            const isError = error?.code === "2367" || error?.code === "18262";
            // As in TypeScript, a whole value can be compared with `null` or `undefined`.
            const isAllowed = [c.S, c.T].some(type => type.every(m => m.name === "null" || m.name === "undefined"));
            if (isError && c.pairs.some(([a, b]) => equal(c.S, c.T, a, b))) report(seed, "equal values, but an error:", show(c.S), "and", show(c.T));
            if (error?.code !== "18263" && isError === (c.canBeEqual || isAllowed)) report(seed, isError ? "reported as never equal:" : "never equal without an error:", show(c.S), "and", show(c.T));
            if (error === undefined) kept.push(c);
            else if (error.code === "18263") total.unclear++;
            else if (error.code === "2367" || error.code === "18262") total.never++;
            else throw new Error(error.message);
        });
        cases = kept;
        // The same comparisons in generic functions, which are written for the type arguments.
        const writeGeneric = cases =>
            prelude + cases.map(({ S, T, pairs }, i) => {
                const values = pairs.flatMap(([a, b]) => [
                    `l${i}<S${i}>(${a.text}, ${b.text})`,
                    `r${i}<T${i}>(${a.text}, ${b.text})`,
                    `both<S${i}, T${i}>(${a.text}, ${b.text})`,
                    `parts<S${i}, T${i}>({ p: [${a.text}] }, { p: [${b.text}] })`,
                ]);
                return `type S${i} = ${show(S)}; type T${i} = ${show(T)}; const l${i} = <V extends Data>(v: V, w: T${i}): boolean => v === w; const r${i} = <W extends Data>(v: S${i}, w: W): boolean => v === w;\n` +
                    `console.log(\`${i} ${values.map(v => "${" + v + "}").join()}\`);\n`;
            }).join("");
        const generic = cases.filter(({ S, T }) => ![S, T].some(type => type.every(m => m.name === "null" || m.name === "undefined")));
        errors = await compile(directory, "generic", writeGeneric(generic));
        for (const [line, [{ code, message }]] of errors) {
            const { S, T } = generic[Math.floor((line - start) / 2)];
            report(seed, "error in a generic function:", show(S), "and", show(T), code, message);
        }
        const specialised = await run(process.execPath, [join(directory, "out-generic/generic.js")]);
        if (specialised.status !== 0) throw new Error(specialised.stderr);
        specialised.stdout.trim().split("\n").forEach((line, i) => {
            const { S, T, pairs } = generic[i];
            const answers = line.slice(line.indexOf(" ") + 1).split(",");
            pairs.forEach(([a, b], j) => {
                const expected = String(equal(S, T, a, b));
                const actual = answers.slice(j * 4, j * 4 + 4);
                total.generic++;
                if (actual.some(answer => answer !== expected)) report(seed, "generic", show(S), "and", show(T), "for", a.text, b.text, "expected", expected, "but got", actual.join());
            });
        });
        errors = await compile(directory, "run", write(cases));
        if (errors.size) throw new Error(JSON.stringify([...errors]));
        const part = (isPart, text) => isPart ? `{ x: ${text} }` : text;
        errors = await compile(
            directory,
            "open",
            prelude + open.map(({ T, pairs, literal, isPart }, i) => {
                const L = showMember(literal);
                return `const g${i} = <T extends Data>(v: ${part(isPart, `${L} | T`)}, w: ${part(isPart, "T")}): boolean => v === w;\n` +
                    `console.log(\`${i} ${pairs.map(([a, b]) => `\${g${i}<${show(T)}>(${part(isPart, a.text)}, ${part(isPart, b.text)})}`).join()}\`);\n`;
            }).join(""),
        );
        // The union of the literal and the type argument can be one that isn't allowed.
        const forbidden = new Set([...errors].map(([line]) => Math.floor((line - start) / 2)));
        for (const [line, [{ code, message }]] of errors) if (!["18219", "18220", "2345", "18241", "2322", "18263"].includes(code)) throw new Error(`${seed} ${line} ${code} ${message}`);
        const opened = await run(process.execPath, [join(directory, "out-open/open.js")]);
        if (opened.status !== 0) throw new Error(opened.stderr);
        opened.stdout.trim().split("\n").forEach((line, i) => {
            if (forbidden.has(i)) return;
            const { S, T, pairs, literal, isPart } = open[i];
            line.split(" ")[1].split(",").forEach((actual, j) => {
                const [a, b] = pairs[j];
                total.open++;
                if (actual !== String(equal(S, T, a, b))) report(seed, "generic", part(isPart, showMember(literal) + " | T"), "for", show(T), a.text, b.text, "but got", actual);
            });
        });
        // A type parameter with a constraint
        const constraints = Array.from({ length: casesPerRound / 2 }, () => {
            const S = makeType(2), T = random(6) ? change(S, 2) : makeType(2);
            const literal = findEqual(S, T, "literals"), plain = findEqual(S, T, true);
            return { S, T, found: random(2) && plain || literal };
        });
        const writeConstraints = cases =>
            prelude + cases.map(({ S, T, found }, i) => {
                const call = found?.type ? `\${h${i}<${show(found.type)}>(${found.a.text}, ${found.b.text})}` : "";
                return `type S${i} = ${show(S)}; type T${i} = ${show(T)};\nconst h${i} = <T extends ${S.some(m => m.name) ? "" : "Data & "}S${i}>(v: T, w: T${i}): boolean => v === w;\nconsole.log(\`${i} ${call}\`);\n`;
            }).join("");
        errors = await compile(directory, "constraint", writeConstraints(constraints));
        const callable = constraints.filter((c, i) => {
            const at = line => errors.get(start + i * 3 + line) ?? [];
            // A union that isn't allowed
            if (at(0).length !== 0) return false;
            total.constraints++;
            const [error] = at(1);
            const isError = error?.code === "2367" || error?.code === "18262";
            if (error && !isError && error.code !== "18263") throw new Error(`${seed} ${error.code} ${error.message}`);
            if (isError) total.neverOfConstraint++;
            const isAllowed = c.T.every(m => m.name === "null" || m.name === "undefined");
            if (error?.code !== "18263" && isError === (c.found !== undefined || isAllowed)) report(seed, isError ? "reported as never equal:" : "never equal without an error:", "T extends", show(c.S), "and", show(c.T), c.found?.a.text ?? "");
            return c.found?.type && !error && at(2).length === 0 && !isAmbiguous(c.found.b, c.T);
        });
        errors = await compile(directory, "constraint-run", writeConstraints(callable));
        if (errors.size) throw new Error(JSON.stringify([...errors]));
        const constrained = await run(process.execPath, [join(directory, "out-constraint-run/constraint-run.js")]);
        if (constrained.status !== 0) throw new Error(constrained.stderr);
        constrained.stdout.trim().split("\n").forEach((line, i) => {
            if (!callable[i]) return;
            const { S, T, found } = callable[i];
            total.values++;
            if (line.split(" ")[1] !== "true") report(seed, "T extends", show(S), "for", show(found.type), "and", show(T), "for", found.a.text, found.b.text, "expected true but got", line);
        });
        const { status, stdout, stderr } = await run(process.execPath, [join(directory, "out-run/run.js")]);
        if (status !== 0) throw new Error(stderr);
        stdout.trim().split("\n").forEach((line, i) => {
            const { S, T, pairs } = cases[i];
            const answers = line.slice(line.indexOf(" ") + 1).split(",");
            const isSame = show(S) === show(T);
            pairs.forEach(([a, b], j) => {
                const expected = String(equal(S, T, a, b));
                const actual = isSame ? answers.slice(j * 3, j * 3 + 3) : [answers[j]];
                total.values++;
                if (expected === "true") total.equal++;
                if (isSame) total.generic++;
                if (actual.some(answer => answer !== expected)) report(seed, show(S), "and", show(T), "for", a.text, b.text, "expected", expected, "but got", actual.join());
            });
        });

        // The error for \`never\` names the narrowed type.
        const narrowing = cases.filter(({ S, T }) => ![...S, ...T].some(isObject));
        errors = await compile(directory, "narrow", prelude + narrowing.map(({ S, T }, i) => `const n${i} = (v: ${show(S)}, w: ${show(T)}): undefined => {\nif (v === w) { const t: never = v; }\nelse { const t: never = v; } };\n`).join(""));
        narrowing.forEach(({ S, T, pairs }, i) => {
            for (const [a, b] of pairs) {
                const isEqual = equal(S, T, a, b);
                const messages = errors.get(start + i * 3 + (isEqual ? 1 : 2)) ?? [];
                const narrowed = messages.map(({ message }) => /^Type '(.*)' is not assignable to type 'never'/.exec(message)?.[1]).find(text => text !== undefined) ?? "never";
                total.narrowed++;
                if (!isIn(narrowed, a)) report(seed, `v: ${show(S)}`, `w: ${show(T)}`, "for", a.text, b.text, isEqual ? "equal" : "different", "but narrowed to", narrowed);
            }
        });

        // The same for constraints. The type argument has the literal of the value, which can be equal although the constraint isn't.
        const constrainedCases = narrowing.filter(({ S, T, pairs }) => S.length > 1 && pairs.length);
        errors = await compile(directory, "narrow-constraint", prelude + constrainedCases.map(({ S, T }, i) => `const n${i} = <V extends ${show(S)}>(v: V, w: ${show(T)}): undefined => {\nif (v === w) { const t: never = v; }\nelse { const t: never = v; }\nif (v === w) { const t: never = w; }\nelse { const t: never = w; } };\n`).join(""));
        constrainedCases.forEach(({ S, T, pairs }, i) => {
            const first = start + i * 5;
            if ((errors.get(first) ?? []).length) return;
            for (const [a, b] of pairs) {
                const own = ["bigint", "double"].includes(a.kind) && !Number.isNaN(a.n) ? { ...a, m: { lit: a.kind, n: a.n } } : a;
                const isEqual = equal([own.m], T, own, b);
                [a, b].forEach((value, side) => {
                    const messages = errors.get(first + side * 2 + (isEqual ? 1 : 2)) ?? [];
                    if (messages.some(({ code }) => ["2367", "18263"].includes(code))) return;
                    const narrowed = messages.map(({ message }) => /^Type '(.*)' is not assignable to type 'never'/.exec(message)?.[1]).find(text => text !== undefined) ?? "never";
                    total.narrowed++;
                    if (narrowed !== "V" && !isIn(narrowed, value)) report(seed, `v: V extends ${show(S)}`, `w: ${show(T)}`, "for", a.text, b.text, isEqual ? "equal" : "different", "but", side ? "w" : "v", "narrowed to", narrowed);
                });
            }
        });
    }
    finally {
        rmSync(directory, { recursive: true, force: true });
    }
};

let next = 0;
await Promise.all(Array.from({ length: Math.min(4, availableParallelism()) }, async () => {
    while (next < Number(rounds)) await runRound(next++);
}));
console.log(total);
process.exitCode = total.differences ? 1 : 0;
