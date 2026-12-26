// Runs the examples in docs/ts-static/member-choice.md, and writes what they do today into the document.
//
//   node .scratch/ts-static/members.mjs [--check] [--compiler <path>]
//
// The first program of the document has the types and values that all others use. In each program, every `console.log` prints one line.
// After it, `// today:` is written by this script, and `// decided:` by hand if the rules of the document give another result.
// Errors of the compiler are written as `// error:` after their line. `--check` changes nothing, and fails if the document is out of date.
import {
    execFile,
    spawnSync,
} from "node:child_process";
import {
    mkdtempSync,
    readFileSync,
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
import { parseArgs } from "node:util";

const root = resolve(import.meta.dirname, "../..");
const file = join(root, "docs/ts-static/member-choice.md");
const { values } = parseArgs({ options: { check: { type: "boolean" }, compiler: { type: "string" } } });

let compiler = values.compiler && resolve(values.compiler);
if (!compiler) {
    const build = spawnSync("node", [join(import.meta.dirname, "run.mjs")], { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] });
    if (build.status !== 0) process.exit(1);
    compiler = build.stdout.trim();
}

const run = (command, args) => new Promise(done => execFile(command, args, (error, stdout, stderr) => done({ failed: !!error, stdout, stderr })));

// Lets `console.log` print one line, however long the value is.
const oneLine = "data:text/javascript,import { inspect } from 'node:util'; inspect.defaultOptions.breakLength = Infinity;";

const text = readFileSync(file, "utf8");
const blocks = [...text.matchAll(/^```ts\n([^]*?)^```$/gm)];
const prelude = blocks[0][1];
const preludeLines = prelude.split("\n").length - 1;

/** Returns the program with new `today` and `error` comments. */
async function update(source) {
    const lines = source.split("\n").slice(0, -1).filter(line => !/^\/\/ (today|error):/.test(line));
    const directory = mkdtempSync(join(tmpdir(), "ts-static-members-"));
    const program = join(directory, "program.ts");
    writeFileSync(join(directory, "package.json"), `{ "type": "module" }`);
    writeFileSync(program, `${prelude}${lines.join("\n")}\nexport {};\n`);
    const compiled = await run(compiler, ["--static", "--target", "esnext", "--module", "esnext", "--pretty", "false", "--rootDir", directory, "--outDir", directory, program]);
    const errors = [...compiled.stdout.matchAll(/^.*program\.ts\((\d+),\d+\): error (TS\d+: .*)$/gm)];
    if (compiled.failed && !errors.length) throw new Error(`The compiler failed for:\n${source}\n${compiled.stdout}${compiled.stderr}`);
    // What a program with errors prints means nothing.
    const { failed, stdout, stderr } = errors.length ? { stdout: "" } : await run("node", ["--import", oneLine, join(directory, "program.js")]);
    const printed = stdout.split("\n").slice(0, -1);
    const logs = lines.filter(line => line.startsWith("console.log(")).length;
    if (failed || !errors.length && printed.length !== logs) throw new Error(`${logs} calls of console.log print ${printed.length} lines in:\n${source}\n${stdout}${stderr}`);
    return lines.flatMap((line, index) => [
        line,
        ...errors.filter(error => Number(error[1]) - preludeLines === index + 1).map(error => `// error: ${error[2]}`),
        ...!errors.length && line.startsWith("console.log(") ? [`// today: ${printed.shift()}`] : [],
    ]).join("\n") + "\n";
}

const results = [];
let next = 1;
await Promise.all(Array.from({ length: Math.min(6, availableParallelism()) }, async () => {
    while (next < blocks.length) {
        const index = next++;
        results[index] = await update(blocks[index][1]);
    }
}));

let end = 0;
let updated = "";
blocks.forEach((block, index) => {
    if (index === 0) return;
    const start = block.index + "```ts\n".length;
    updated += text.slice(end, start) + results[index];
    end = start + block[1].length;
});
updated += text.slice(end);

const count = pattern => updated.match(pattern)?.length ?? 0;
console.log(`${blocks.length - 1} programs, ${count(/^\/\/ today:/gm)} results, ${count(/^\/\/ decided:/gm)} of them different by the decided rules`);
if (updated !== text) {
    if (values.check) {
        console.error("The document is out of date. Run members.mjs without --check, and look at the difference.");
        process.exitCode = 1;
    }
    else {
        writeFileSync(file, updated);
    }
}
