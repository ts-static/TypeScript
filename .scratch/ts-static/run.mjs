// Builds the compiler, then compiles small ts-static programs with it and runs them.
//
//   node .scratch/ts-static/run.mjs [--show] [--compiler <path>] [file.ts…]
//
// Prints the errors of each program and its output, with `--show` also the emitted JavaScript. Without files, it only builds. The
// first line is the path of the compiler, for the models. `--compiler` uses another one instead of building, such as a copy from
// before a change.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
    existsSync,
    mkdirSync,
    mkdtempSync,
    readFileSync,
    writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import {
    basename,
    dirname,
    join,
    resolve,
} from "node:path";
import { parseArgs } from "node:util";

const root = resolve(import.meta.dirname, "../..");
const { values, positionals: files } = parseArgs({
    allowPositionals: true,
    options: { show: { type: "boolean" }, compiler: { type: "string" } },
});

/** Runs a command with its output on the terminal, and returns whether it succeeded. */
function run(command, args) {
    const { status, error } = spawnSync(command, args, { stdio: "inherit" });
    if (error) console.error(String(error));
    return status === 0;
}

let compiler = values.compiler && resolve(values.compiler);
if (!compiler) {
    // Each checkout has its own compiler, because two agents can work at the same time.
    const directory = join(tmpdir(), `ts-static-run-${createHash("sha256").update(root).digest("hex").slice(0, 8)}`);
    mkdirSync(directory, { recursive: true });
    compiler = join(directory, process.platform === "win32" ? "tsc.exe" : "tsc");
    // Without `-pgo=off`, Go compiles all packages once more, see `build` in check.mjs.
    if (!run("go", ["-C", join(root, "tsc"), "build", "-pgo=off", "-o", compiler, "./cmd/tsc"])) process.exit(1);
}
console.log(compiler);

let failed = false;
for (const file of files.map(name => resolve(name))) {
    if (files.length > 1) console.log(`== ${file}`);
    const output = mkdtempSync(join(tmpdir(), "ts-static-program-"));
    writeFileSync(join(output, "package.json"), `{ "type": "module" }`);
    const options = ["--static", "--target", "esnext", "--module", "esnext", "--pretty", "false", "--rootDir", dirname(file), "--outDir", output];
    if (!run(compiler, [...options, file])) failed = true;
    // Programs with errors are emitted too.
    const emitted = join(output, basename(file).replace(/\.ts$/, ".js"));
    if (!existsSync(emitted)) continue;
    if (values.show) console.log(readFileSync(emitted, "utf8"));
    if (!run("node", [emitted])) failed = true;
}
process.exitCode = failed ? 1 : 0;
