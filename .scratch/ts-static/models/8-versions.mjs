// Compares generic functions with the same functions written out for one type argument (ADR 0006).
// Each case is a random function with a parameter of a union that mentions `T`. It either calls `match` with random handlers,
// or converts its parameter to another union. It is called through other generic functions, which are in the same file or in
// two others. Both programs must print the same. The specialised one relies on the rules that the other models check.
//
// A conversion in a generic function chooses the member of a union before `T` is known, so a difference isn't always a bug.
// None has been found with the types below.
// A case that is an error in both programs isn't compared. One that is an error only in the generic program is counted.
// Usage: node 8-versions.mjs <tsc binary> [seed] [cases] [match | conversions] [checkers]
// The binary is built with: go -C tsc build -o <tsc binary> ./cmd/tsc
import { spawnSync } from "node:child_process";
import {
    mkdtempSync,
    readFileSync,
    rmSync,
    writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import {
    join,
    resolve,
} from "node:path";
import { pathToFileURL } from "node:url";
const [, , binary, seed0 = "1", N = "1000", mode = "match", checkers = "4"] = process.argv;
if (!binary || !["match", "conversions"].includes(mode)) throw new Error("Usage: node 8-versions.mjs <tsc binary> [seed] [cases] [match | conversions] [checkers]");
let seed = +seed0;
const random = () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const chance = p => random() < p;
const pick = a => a[Math.floor(random() * a.length)];
const unique = a => [...new Set(a)];

// Type arguments, with values of them
const typeArguments = {
    "string": [`"s"`, `"a"`],
    "double": ["1.5"],
    "null": ["null"],
    '"a"': [`"a"`],
    "F": ["f"],
    "G": ["g"],
    "F | null": ["f", "null"],
    "F | G": ["f", "g"],
    "string[]": [`["s"]`, "[]"],
    "[string, double]": [`["s", 1.5]`],
    "{ x: string }": [`{ x: "s" }`],
    "{ x: string; y: double }": [`{ x: "s", y: 1.5 }`],
    "{ x: 1; y: 2 }": ["{ x: 1, y: 2 }"],
    "{ x: F }": ["{ x: f }"],
    "{ x: G } | { x: F }": ["{ x: f }", "{ x: g }"],
};
// Members of unions, with a value for a given value of `T`
const members = {
    "T": v => v,
    "string": () => pick(typeArguments.string),
    "double": () => "1.5",
    "null": () => "null",
    "F": () => "f",
    "G": () => "g",
    "{ x: T }": v => `{ x: ${v} }`,
    "{ x: T; y: double }": v => `{ x: ${v}, y: 1.5 }`,
    "{ x: string }": () => `{ x: "s" }`,
    "{ x: 1; y: 2 }": () => "{ x: 1, y: 2 }",
    "{ x: 1 }": () => "{ x: 1 }",
    "T[]": v => `[${v}]`,
    "[T, double]": v => `[${v}, 1.5]`,
    "(() => T)": v => `() => (${v})`,
    "{ k: 1; h: T }": v => `{ k: 1, h: ${v} }`,
    "{ k: 2; h: F }": () => "{ k: 2, h: f }",
};
const names = Object.keys(members);
// Members that lose a property when they are converted
const smaller = { "{ x: 1; y: 2 }": "{ x: 1 }", "{ x: T; y: double }": "{ x: T }" };

const newCase = () => {
    const argument = pick(Object.keys(typeArguments));
    const source = unique(Array.from({ length: pick([1, 2, 3]) }, () => pick(names)));
    if (chance(0.5) && !source.includes("T")) source.push("T");
    let result = "string", body;
    if (mode === "match") {
        const handlers = unique([pick(chance(0.6) ? source : names), pick(chance(0.3) ? source : names)]).slice(0, pick([1, 2]));
        body = `match(v, ${handlers.map((type, i) => `(v${i}: ${type}) => tag + "${i}"`).join(", ")}, rest => tag + "rest")`;
    }
    else {
        const target = unique([...source.map(m => chance(0.4) ? smaller[m] ?? m : m), ...chance(0.5) ? [pick(names)] : []]);
        if (chance(0.4)) target.reverse();
        result = target.join(" | ");
        body = "v";
    }
    const values = Array.from({ length: 3 }, () => members[pick(source)](pick(typeArguments[argument])));
    return { argument, parameter: source.join(" | "), result, body, values, isLocal: chance(0.3), hasProbe: mode !== "match" && chance(0.4) };
};

const types = "type F = () => string;\ntype G = () => double;\n";
const constants = tag => `${types}const f: F = () => "f";\nconst g: G = () => 1.5;\nconst tag = "${tag}";\n`;
const fill = (type, argument) => type.replace(/\bT\b/g, `(${argument})`);
const signature = ({ parameter, result }, name) => `<${name}>(v: ${parameter}): ${result}`.replace(/\bT\b/g, name);

// The file names start with g for the generic program, h and i for the files that it imports, and s for the specialised one.
const write = (dir, c, i) => {
    const { argument, parameter, result, body, values } = c;
    const filled = fill(result, argument);
    // `probe` finds out whether a function has the right label. The results are exports, because `console.log` accepts no functions.
    const show = `function show(r: ${filled}): ${filled} { return r; }\n`
        + (c.hasProbe ? `const probe = (r: ${filled}): string => match(r, (f: F) => "F" + f(), rest => "other");\n` : "");
    const calls = (name, part) => values.map((v, j) => `export const ${part}${j} = show(${name}(${v}));${c.hasProbe ? ` export const ${part}${j}_probe = probe(${name}(${v}));` : ""}\n`).join("");
    const inner = `const inner = ${signature(c, "T")} => ${body};\nexport function fn${signature(c, "T")} { return inner<T>(v); }\n`;
    const outer = fn => `export const outer = ${signature(c, "U")} => ${fn}<U>(v);\n`;
    const genericCalls = show + calls(`fn<${argument}>`, "a") + calls(`outer<${argument}>`, "b");
    if (c.isLocal) {
        writeFileSync(`${dir}g${i}.ts`, constants("") + inner + outer("fn") + genericCalls);
    }
    else {
        writeFileSync(`${dir}h${i}.ts`, constants("") + inner);
        writeFileSync(`${dir}i${i}.ts`, `import * as h from "./h${i}.js";\n${types}${outer("h.fn")}`);
        // The copies must not use the `tag` of this file.
        writeFileSync(`${dir}g${i}.ts`, `import { fn } from "./h${i}.js";\nimport { outer } from "./i${i}.js";\n${constants("wrong ")}${genericCalls}`);
    }
    writeFileSync(`${dir}s${i}.ts`, `${constants("")}${show}function fn(v: ${fill(parameter, argument)}): ${filled} { return ${fill(body, argument)}; }\n${calls("fn", "a")}${calls("fn", "b")}`);
};

const dir = mkdtempSync(join(tmpdir(), "versions-")) + "/";
process.on("exit", () => rmSync(dir, { recursive: true, force: true }));
const cases = Array.from({ length: +N }, newCase);
cases.forEach((c, i) => write(dir, c, i));
writeFileSync(dir + "package.json", `{ "type": "module" }`);
writeFileSync(dir + "tsconfig.json", JSON.stringify({ compilerOptions: { static: true, target: "esnext", module: "nodenext", rootDir: ".", outDir: "out", types: [] }, include: ["*.ts"] }));
const { stdout, stderr, error } = spawnSync(resolve(binary), ["-p", dir, "--pretty", "false", "--checkers", checkers], { encoding: "utf8", maxBuffer: 1 << 28 });
if (error) throw error;
if (stderr) throw new Error(stderr.slice(0, 2000));
const errors = { generic: {}, specialised: {} };
for (const line of stdout.split("\n").filter(line => /^\S.*error TS/.test(line))) {
    const m = /([ghis])(\d+)\.ts\(\d+,\d+\): error (TS\d+: .*)/.exec(line);
    // After a syntax error, the compiler reports no other errors.
    if (!m || /error TS1\d{3}:/.test(line)) throw new Error(line);
    errors[m[1] === "s" ? "specialised" : "generic"][m[2]] ??= m[3];
}

const text = v =>
    typeof v === "function" ? `() => ${text(v())}`
        : Array.isArray(v) ? `[${v.map(text).join(", ")}]`
        : v && typeof v === "object" ? `{ ${Object.keys(v).sort().map(k => `${k}: ${text(v[k])}`).join(", ")} }`
        : typeof v === "bigint" ? `${v}n`
        : JSON.stringify(v) ?? "undefined";
const run = async name => {
    try {
        const module = await import(pathToFileURL(`${dir}out/${name}.js`).href);
        return Object.keys(module).filter(key => /^[ab]\d/.test(key)).map(key => `${key}: ${text(module[key])}`).join("; ");
    }
    catch (e) {
        return "threw " + e.message;
    }
};
let compared = 0, wrong = 0;
const rejected = {};
for (const [i, c] of cases.entries()) {
    if (errors.specialised[i]) continue;
    if (errors.generic[i]) {
        (rejected[errors.generic[i].slice(0, 7)] ??= []).push(`${i}: ${errors.generic[i]}`);
        continue;
    }
    compared++;
    const actual = await run("g" + i), expected = await run("s" + i);
    if (actual !== expected && wrong++ < 4) {
        const files = (c.isLocal ? ["g"] : ["h", "i", "g"]).map(name => `// ${name}${i}.ts\n${readFileSync(`${dir}${name}${i}.ts`, "utf8")}`);
        console.log(`WRONG\n${files.join("\n")}\n  expected ${expected}\n  actual   ${actual}\n`);
    }
}
if (wrong) process.exitCode = 1;
console.log({ seed: seed0, mode, cases: cases.length, compared, wrong, rejected: Object.fromEntries(Object.entries(rejected).map(([code, list]) => [code, list.length])) });
for (const list of Object.values(rejected)) console.log(list.slice(0, 3).join("\n"));
