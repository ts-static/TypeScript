// Compiles and runs the examples in documents and tickets with two compilers, and prints those whose errors or output differ.
// Without files, it takes the documents of ts-static and all open tickets.
//
//   node .scratch/ts-static/compare-examples.mjs <old tsc> <new tsc> [file…]
//
// `run.mjs` without a file builds a compiler and prints its path. Copy the old one before you change the code, or build it in the
// second worktree from an earlier commit. The examples in member-choice.md need the types at its start, so `members.mjs` checks them.
import { execFile } from "node:child_process";
import {
    existsSync,
    globSync,
    mkdirSync,
    mkdtempSync,
    readFileSync,
    rmSync,
    writeFileSync,
} from "node:fs";
import {
    availableParallelism,
    tmpdir,
} from "node:os";
import {
    basename,
    join,
    resolve,
} from "node:path";

const [before, after, ...chosen] = process.argv.slice(2).map(path => resolve(path));
if (!after) {
    console.error("Usage: compare-examples.mjs <old tsc> <new tsc> [file…]");
    process.exit(1);
}
const repository = resolve(import.meta.dirname, "../..");
const files = chosen.length ? chosen : globSync(["docs/ts-static/*.md", "docs/adr/*.md", "GLOSSARY.md", ".scratch/ts-static/*.md", ".scratch/ts-static/issues/open-*.md"], { cwd: repository }).sort().map(file => join(repository, file));

const directory = mkdtempSync(join(tmpdir(), "ts-static-examples-"));
writeFileSync(join(directory, "package.json"), '{ "type": "module" }');
const run = (command, args) => new Promise(done => execFile(command, args, { timeout: 20_000 }, (_, stdout, stderr) => done(stdout + stderr.split("\n").filter(line => /Error/.test(line)).slice(0, 2).join("\n"))));

const examples = files.flatMap(file => {
    const text = readFileSync(file, "utf8");
    return [...text.matchAll(/```ts\n([\s\S]*?)```/g)].map(match => ({ file, code: match[1], line: text.slice(0, match.index).split("\n").length + 1 }));
});
const check = async (compiler, name, code, index) => {
    const output = join(directory, name, String(index));
    mkdirSync(output, { recursive: true });
    const source = join(output, "example.ts");
    writeFileSync(source, "export {};\n" + code);
    const errors = await run(compiler, ["--static", "--target", "esnext", "--module", "esnext", "--pretty", "false", "--outDir", output, source]);
    const script = join(output, "example.js");
    const printed = existsSync(script) ? await run(process.execPath, [script]) : "";
    return (errors.replaceAll(/^.*?example\.ts\((\d+)/gm, (_, line) => `(${line - 1}`) + printed).replaceAll(output, "");
};

const results = [];
let next = 0;
await Promise.all(Array.from({ length: Math.max(1, availableParallelism() >> 1) }, async () => {
    while (next < examples.length) {
        const index = next++, { code } = examples[index];
        results[index] = [await check(before, "before", code, index), await check(after, "after", code, index)];
    }
}));
rmSync(directory, { recursive: true });

let differences = 0;
for (const [index, { file, line, code }] of examples.entries()) {
    const [old, now] = results[index];
    if (old === now) continue;
    differences++;
    console.log(`##### ${basename(file)}:${line}\n${code}<<< before\n${old}\n>>> after\n${now}\n`);
}
console.log(`${examples.length} examples in ${files.length} files, ${differences} with another result`);
