// Compares four answers of the compiler about a text and a template literal type with a model of the rules: whether the literal
// converts to the type, whether `match` finds that it fits, into which parts an array pattern splits it, also when the pattern
// takes inner templates apart, and what `infer` gives for templates with numbers.
//
//   node 12-template-parts.mjs <tsc> [seed] [rounds]
import { spawnSync } from "node:child_process";
import {
    mkdtempSync,
    rmSync,
    writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const [compiler, firstSeed = "1", rounds = "3"] = process.argv.slice(2);
let state = Number(firstSeed);
// mulberry32
const random = n => {
    state = state + 0x6d2b79f5 | 0;
    let t = Math.imul(state ^ state >>> 15, 1 | state);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return Math.floor(((t ^ t >>> 14) >>> 0) / 2 ** 32 * n);
};
const pick = list => list[random(list.length)];
const quote = text => JSON.stringify(text).replaceAll("\u2028", "\\u2028");
const escape = text => text.replace(/[\\$`]/g, "\\$&").replaceAll("\n", "\\n");

const fixed = ["", "", "", "e", "-", ".", "a", "px", "1", "/", "$", "\\", "\n", "\u{1f600}"];
const numbers = ["1", "-2", "1.50", "1e21", "NaN", "-Infinity", ".5", "007", "+3", "12", "1.5e3"];
const texts = ["", "a", "b", "-", "e", "1", "px", "a-b", "/", "\n", ...numbers];
const choices = ["a", "ab", "b", "bc", "c", "px", "%", "1", "12", "-", "", "e1"];

// A placeholder is a kind of value, a list of literals, or a union of inner templates, which can start with the literal "auto".
const makePlaceholder = depth => {
    const kind = random(depth > 0 ? 9 : 6);
    if (kind < 4) return { kind: pick(["string", "string", "double", "bigint", "decimal"]) };
    if (kind === 4) return { kind: "boolean" };
    if (kind === 5) return { kind: "choice", literals: [...new Set([pick(choices), pick(choices), pick(choices), "zz"])] };
    const templates = [makeTemplate(depth - 1)];
    if (!random(3)) templates.push(makeTemplate(depth - 1));
    // "auto" fits no template that starts with a number, so no template absorbs it.
    if (!random(3) && templates.every(({ fixed, parts }) => fixed[0] === "" && ["double", "bigint", "decimal"].includes(parts[0].kind))) {
        return { kind: "inner", auto: true, templates };
    }
    return { kind: "inner", templates };
};
const makeTemplate = depth => {
    const parts = [], between = [pick(fixed)];
    for (let n = 1 + random(3); n > 0; n--) {
        parts.push(makePlaceholder(depth));
        between.push(pick(fixed));
    }
    const template = { fixed: between, parts };
    return canBeAnyString(template) || countMembers(template) >= 100_000 ? makeTemplate(depth) : template;
};
// Such a template is the type `string`, which has no parts.
const canBeAnyString = ({ fixed, parts }) =>
    fixed.every(text => text === "") &&
    parts.every(part => part.kind === "string" || part.kind === "choice" && part.literals.includes("") || part.kind === "inner" && part.templates.some(canBeAnyString));
// The compiler makes a union of all combinations of the members of the placeholders, and reports TS2590 from 100,000 on.
const countMembers = ({ parts }) =>
    parts.reduce((count, part) => {
        switch (part.kind) {
            case "boolean":
                return count * 2;
            case "choice":
                return count * part.literals.length;
            case "inner":
                return count * part.templates.reduce((sum, template) => sum + countMembers(template), part.auto ? 1 : 0);
        }
        return count;
    }, 1);

const writePlaceholder = part => {
    switch (part.kind) {
        case "choice":
            return part.literals.map(quote).join(" | ");
        case "inner":
            return [...part.auto ? [`"auto"`] : [], ...part.templates.map(writeTemplate)].join(" | ");
    }
    return part.kind;
};
const writeTemplate = ({ fixed, parts }) => "`" + escape(fixed[0]) + parts.map((part, i) => "${" + writePlaceholder(part) + "}" + escape(fixed[i + 1])).join("") + "`";

const makeText = part => {
    switch (part.kind) {
        case "string":
            return pick(texts);
        case "boolean":
            return pick(["true", "false"]);
        case "choice":
            return pick(part.literals);
        case "inner":
            return part.auto && !random(3) ? "auto" : makeTextOf(pick(part.templates));
        case "bigint":
            return pick(["1", "-2", "007", "+3", "12"]);
        case "decimal":
            return pick(numbers.filter(text => !/[Ny]/.test(text)));
    }
    return pick(numbers);
};
const makeTextOf = ({ fixed, parts }) => fixed[0] + parts.map((part, i) => makeText(part) + fixed[i + 1]).join("");
const disturb = text => {
    // Half of a surrogate pair couldn't be printed.
    const characters = [...text], i = random(characters.length + 1);
    const before = characters.slice(0, i).join("");
    return pick([before + characters.slice(i + 1).join(""), before + pick(texts) + characters.slice(i).join(""), text + pick(texts)]);
};

const syntax = { bigint: /^[+-]?\d+$/, decimal: /^[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?$/, double: /^([+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?|NaN|[+-]?Infinity)$/ };
// The rules: yields every way to read a placeholder at a position, the preferred one first.
function* readPart(part, text, start) {
    switch (part.kind) {
        case "string":
            for (let end = start; end <= text.length; end++) yield { end };
            return;
        case "boolean":
        case "choice":
            for (const literal of part.literals ?? ["false", "true"]) if (text.startsWith(literal, start)) yield { end: start + literal.length };
            return;
        case "inner":
            if (part.auto && text.startsWith("auto", start)) yield { end: start + 4 };
            for (const [index, template] of part.templates.entries()) for (const { end, parts } of readTemplate(template, text, start)) yield { end, index, parts };
            return;
    }
    for (let end = text.length; end > start; end--) if (syntax[part.kind].test(text.slice(start, end))) yield { end };
}
function* readTemplate({ fixed, parts }, text, start, index = 0) {
    if (!text.startsWith(fixed[index], start)) return;
    start += fixed[index].length;
    if (index === parts.length) return yield { end: start, parts: [] };
    for (const read of readPart(parts[index], text, start)) {
        for (const rest of readTemplate({ fixed, parts }, text, read.end, index + 1)) {
            yield { end: rest.end, parts: [{ text: text.slice(start, read.end), inner: read.parts, index: read.index }, ...rest.parts] };
        }
    }
}
const split = (template, text) => {
    for (const { end, parts } of readTemplate(template, text, 0)) if (end === text.length) return parts;
};

// The names of the parts in a pattern. An inner template without alternatives can be taken apart by a nested pattern.
const isNested = part => part.kind === "inner" && !part.auto && part.templates.length === 1;
const makePattern = (template, names, depth) =>
    "[" + template.parts.map(part => {
        if (depth > 0 && isNested(part) && random(2)) {
            part.taken = true;
            return makePattern(part.templates[0], names, depth - 1);
        }
        part.taken = false;
        names.push(`p${names.length}`);
        return names.at(-1);
    }).join(", ") + "]";

const directory = mkdtempSync(join(tmpdir(), "parts-"));
let count = 0, fitting = 0, inferred = 0, nested = 0, differences = 0;
const differ = (what, details) => {
    if (++differences <= 10) console.log("Difference:", what, details);
};
try {
    writeFileSync(join(directory, "package.json"), `{ "type": "module" }`);
    writeFileSync(join(directory, "tsconfig.json"), JSON.stringify({ compilerOptions: { static: true, outDir: "out", target: "esnext", module: "esnext", noErrorTruncation: true }, files: ["a.ts", "b.ts"] }));
    for (let round = 0; round < Number(rounds); round++) {
        const cases = [], inferences = [];
        while (cases.length < 700) {
            const template = makeTemplate(2), names = [];
            const text = random(4) ? makeTextOf(template) : disturb(makeTextOf(template));
            const pattern = makePattern(template, names, 2);
            cases.push({ template, text, pattern, names, type: writeTemplate(template) });
        }
        while (inferences.length < 700) {
            const template = makeTemplate(0);
            const isNumber = part => ["double", "bigint", "decimal"].includes(part.kind);
            if (!template.parts.some(isNumber)) continue;
            const text = random(4) ? makeTextOf(template) : disturb(makeTextOf(template));
            // The parts are inferred as texts, by putting each of them between two marks.
            const holes = template.parts.map((part, i) => "${infer P" + i + (part.kind === "string" ? "" : ` extends ${writePlaceholder(part)}`) + "}" + escape(template.fixed[i + 1]));
            inferences.push({ template, text, type: `${quote(text)} extends \`${escape(template.fixed[0])}${holes.join("")}\` ? [${template.parts.map((_, i) => `P${i}`).join(", ")}] : "none"` });
        }
        writeFileSync(join(directory, "a.ts"), cases.map(({ text, type, pattern, names }, i) => `const c${i}: ${type} = ${quote(text)}; console.log("${i}" + ((v: string) => match(v, (${pattern}: ${type}) => \`${names.map(name => `\\u0001\${${name}}`).join("")}\`, rest => "\\u0001none"))(${quote(text)}) + "\\u0002");`).join("\n") + "\nexport {};\n");
        writeFileSync(join(directory, "b.ts"), inferences.map(({ type }, i) => `const i${i}: ${type} = 0;`).join("\n") + "\nexport {};\n");
        const compiled = spawnSync(compiler, ["-p", directory, "--pretty", "false"], { encoding: "utf8", maxBuffer: 2 ** 28 });
        if (compiled.status === null || /panic:/.test(compiled.stderr)) throw new Error(compiled.stderr.slice(0, 2000));
        const rejected = new Set(), given = new Map();
        for (const line of compiled.stdout.split("\n").filter(line => /error TS/.test(line))) {
            const [, file, number, code, message] = /([ab])\.ts\((\d+),\d+\): error (TS\d+): (.*)$/.exec(line);
            if (file === "b") given.set(number - 1, message);
            else if (["TS2322", "TS2820"].includes(code)) rejected.add(number - 1);
            else throw new Error(`${line}\n${JSON.stringify(cases[number - 1])}`);
        }
        const run = spawnSync(process.execPath, [join(directory, "out/a.js")], { encoding: "utf8", maxBuffer: 2 ** 28 });
        if (run.status !== 0) throw new Error(run.stderr);
        const { toDecimal } = await import(pathToFileURL(join(directory, "out/ts-static-runtime.mjs")));
        const print = (part, text) => part.kind === "double" ? `${Number(text)}` : part.kind === "bigint" ? `${BigInt(text)}` : part.kind === "decimal" ? `${toDecimal(text)}` : text;
        const flatten = (template, read) => template.parts.flatMap((part, i) => part.taken ? flatten(part.templates[0], read[i].inner) : [print(part, read[i].text)]);
        const lines = run.stdout.split("\u0002\n").slice(0, -1);
        if (lines.length !== cases.length) throw new Error("Lines are missing");
        for (const line of lines) {
            const [i, ...parts] = line.split("\u0001");
            const { template, text, type, pattern } = cases[i];
            const read = split(template, text);
            const expected = read ? flatten(template, read) : ["none"];
            count++;
            if (read) fitting++;
            if (read && template.parts.some(part => part.taken)) nested++;
            if (JSON.stringify(parts) !== JSON.stringify(expected)) differ("pattern", { type, text, pattern, parts, expected });
            if (rejected.has(Number(i)) === !!read) differ("literal", { type, text, fits: !!read });
        }
        for (const [i, { template, text, type }] of inferences.entries()) {
            const message = given.get(i);
            const read = split(template, text);
            const result = /is not assignable to type '([^]*)'\.$/.exec(message ?? "")?.[1];
            if (result === undefined) throw new Error(`${type}: ${message}`);
            if (read) inferred++;
            // The type `string` of a part shows how the text was split. Numbers keep their value only if they are written in the shortest way.
            const expected = read ? "[" + read.map(({ text }, j) => {
                const { kind } = template.parts[j];
                return kind === "string" || kind === "choice" ? JSON.stringify(text) : kind === "boolean" ? text : "?";
            }).join(", ") + "]" : `"none"`;
            const shape = expected.split("?").map(text => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("[^,]*");
            if (!new RegExp(`^${shape}$`).test(result)) differ("infer", { type, result, expected });
        }
    }
}
finally {
    rmSync(directory, { recursive: true, force: true });
}
console.log(`${count} texts, ${fitting} of them fit, ${nested} with nested patterns; ${inferred} texts split by infer; ${differences} differences`);
process.exitCode = differences ? 1 : 0;
