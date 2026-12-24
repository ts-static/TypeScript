// Compares two answers of the compiler: whether the type of a literal converts to a template literal type, and whether `match`
// finds at runtime that the text fits it.
//
//   node 11-template-strings.mjs <tsc> [seed] [rounds]
import { spawnSync } from "node:child_process";
import {
    mkdtempSync,
    readFileSync,
    rmSync,
    writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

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

const holes = ["string", "double", "bigint", "decimal"];
const fixed = ["", "", "", "e", "-", ".", "a", "px", "1", "/", "$", "N", "\\", "\n", "\u{1f600}"];
const numbers = ["1", "-2", "1.50", "1e21", "NaN", "-Infinity", ".5", "007", "+3"];
const texts = ["", "0", "-", "+", ".", "e", "5e", "a", "px", "/", "$", " ", "0x1", "\n", "\u2028", ...numbers];
const escape = text => text.replace(/[\\$`]/g, "\\$&").replaceAll("\n", "\\n");

// U+2028 would end the line, and the errors are found by their lines.
const quote = text => JSON.stringify(text).replaceAll("\u2028", "\\u2028");

const directory = mkdtempSync(join(tmpdir(), "templates-"));
let count = 0, fitting = 0, differences = 0;
try {
    writeFileSync(join(directory, "package.json"), `{ "type": "module" }`);
    writeFileSync(join(directory, "tsconfig.json"), JSON.stringify({ compilerOptions: { static: true, outDir: "out", target: "esnext", module: "esnext" }, files: ["a.ts"] }));
    for (let round = 0; round < Number(rounds); round++) {
        const cases = [];
        while (cases.length < 2000) {
            let text = pick(fixed), template = escape(text);
            const chosen = [];
            for (let n = 1 + random(3); n > 0; n--) {
                const hole = pick(holes), end = pick(fixed);
                chosen.push(hole + end);
                template += "${" + hole + "}" + escape(end);
                text += (random(4) ? pick(hole === "string" ? texts : numbers) : pick(texts) + pick(texts)) + (random(12) ? end : pick(fixed));
            }
            // This is the type `string`.
            if (chosen.every(part => part === "string") && template.startsWith("${")) continue;
            cases.push({ template, text });
        }
        writeFileSync(join(directory, "a.ts"), cases.map(({ template, text }, i) => `const c${i}: \`${template}\` = ${quote(text)}; console.log("${i}", ((v: string) => match(v, (_: \`${template}\`) => "yes", rest => "no"))(${quote(text)}));`).join("\n") + "\n");
        const compiled = spawnSync(compiler, ["-p", directory, "--pretty", "false"], { encoding: "utf8", maxBuffer: 2 ** 28 });
        const rejected = new Set();
        for (const line of compiled.stdout.split("\n").filter(line => /error TS/.test(line))) {
            const [, number, code] = /^.*\((\d+),\d+\): error (TS\d+)/.exec(line);
            if (code !== "TS2322") throw new Error(line);
            rejected.add(Number(number) - 1);
        }
        const run = spawnSync(process.execPath, [join(directory, "out/a.js")], { encoding: "utf8", maxBuffer: 2 ** 28 });
        if (run.status !== 0) throw new Error(run.stderr);
        const lines = run.stdout.trim().split("\n");
        if (lines.length !== cases.length) throw new Error("Lines are missing");
        for (const line of lines) {
            const [i, answer] = line.split(" ");
            count++;
            if (answer === "yes") fitting++;
            if (rejected.has(Number(i)) === (answer === "yes") && ++differences <= 10) console.log("Difference:", cases[i], "at runtime:", answer);
        }
    }
}
finally {
    rmSync(directory, { recursive: true, force: true });
}
console.log(`${count} texts, ${fitting} of them fit, ${differences} differences`);
process.exitCode = differences ? 1 : 0;
