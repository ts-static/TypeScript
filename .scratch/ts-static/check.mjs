// Checks ts-static and prints only what needs attention.
//
//   node .scratch/ts-static/check.mjs quick [model…]   static tests, a few seconds
//   node .scratch/ts-static/check.mjs full             all Go tests, lint, format and the models that test the compiler
//
// `quick 7 8` also runs models 7 and 8. See models/README.md for what they test. Every run uses another seed, which is part of the
// command that is printed when a model fails. That command is also added to models/seeds.json and runs again in every check, so that
// another seed doesn't hide the bug. With a `ticket` in its entry, it is a known bug and doesn't run.
import { spawn } from "node:child_process";
import {
    createWriteStream,
    mkdtempSync,
    readFileSync,
    writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import {
    join,
    resolve,
} from "node:path";

const root = resolve(import.meta.dirname, "../..");
const [mode, ...chosen] = process.argv.slice(2);
const seed = String(Date.now() % 1_000_000);
const seedsFile = join(root, ".scratch/ts-static/models/seeds.json");
// The arguments after the compiler. The numbers are small, so that each run takes only a few seconds.
const models = {
    6: ["6-emitted-conversions.mjs", [seed, "1000"], [seed, "300", "functions"], [seed, "1000", "inherited"]],
    7: ["7-match-contents.mjs", [seed, "10"], [seed, "20", "generic"], [seed, "10", "inherited"]],
    8: ["8-versions.mjs", [seed, "600", "match"], [seed, "600", "conversions"]],
    9: ["9-inherited-reads.mjs", [seed, "1000"]],
    11: ["11-template-strings.mjs", [seed, "3"]],
    12: ["12-template-parts.mjs", [seed, "3"]],
    13: ["13-equality.mjs", [seed, "40"]],
    14: ["14-recursive-constraints.mjs", [seed, "40"]],
    15: ["15-growing-conversions.mjs", [seed, "30"], [seed, "15", "generic"]],
    17: ["17-generic-bodies.mjs", [seed, "900"]],
    18: ["18-exported-values.mjs", [seed, "250"]],
};
if (!["quick", "full"].includes(mode) || mode === "full" && chosen.length || chosen.some(model => !Object.hasOwn(models, model))) {
    console.error(`Usage: check.mjs quick [model…] | full\nModels: ${Object.keys(models).join(", ")}`);
    process.exit(2);
}

const logs = mkdtempSync(join(tmpdir(), "ts-static-check-"));
let failures = 0;

/** Runs a command with its output in a log file, and prints one line, or what `summarize` finds in the output if it fails. */
async function check(name, command, args, summarize = lastLines) {
    const log = join(logs, `${name.replace(/\W+/g, "-")}.log`);
    const start = performance.now();
    const status = await new Promise(done => {
        const file = createWriteStream(log);
        const child = spawn(command, args, { cwd: root, stdio: ["ignore", "pipe", "pipe"] });
        child.stdout.pipe(file, { end: false });
        child.stderr.pipe(file, { end: false });
        child.on("error", error => file.end(String(error), () => done(-1)));
        child.on("close", code => file.end(() => done(code ?? -1)));
    });
    const seconds = Math.round((performance.now() - start) / 1000);
    if (status === 0) {
        console.log(`ok    ${name} (${seconds}s)`);
        return true;
    }
    failures++;
    console.log(`FAIL  ${name} (${seconds}s), exit code ${status}\n      ${[command, ...args].join(" ")}\n      ${log}`);
    console.log(summarize(readFileSync(log, "utf8")).replace(/^/gm, "      "));
    return false;
}

function lastLines(output) {
    return output.trimEnd().split("\n").slice(-30).join("\n");
}

/** Lists the changed baselines, and the names and messages of all other tests that failed. */
function summarizeTests(output) {
    const baselines = new Set();
    const others = [];
    let failed = "";
    for (const line of output.split("\n")) {
        const baseline = /(new baseline created at|the baseline file) .*?[\\/]baselines[\\/](?:local|reference)[\\/](.+?)( has changed| should be deleted)?\.(?: \(|$)/.exec(line);
        if (baseline) {
            baselines.add(`${baseline[1].startsWith("new") ? "new    " : baseline[3] === " has changed" ? "changed" : "delete "} ${baseline[2]}`);
        }
        else if (/^\s*--- FAIL/.test(line)) {
            failed = line.trim();
        }
        // The rest is about packages without failures, or written by tests that pass, with a time.
        else if (line.trim() && !/^(?:ok|FAIL|PASS|exit status)\b|^\?|^\[\d\d:/.test(line)) {
            if (failed) others.push(failed);
            failed = "";
            others.push(line);
        }
    }
    const parts = [];
    if (baselines.size) parts.push(`${baselines.size} baseline(s) differ:`, ...[...baselines].sort());
    if (others.length) parts.push(...others.slice(0, 60), ...others.length > 60 ? [`… ${others.length - 60} more lines in the log`] : []);
    return parts.length ? parts.join("\n") : lastLines(output);
}

const compiler = join(logs, process.platform === "win32" ? "tsc.exe" : "tsc");

/**
 * Builds the compiler for the models. Without `-pgo=off`, Go would compile all packages once more for `cmd/tsc`, with its profile
 * `default.pgo`, which changes only the speed of the compiler.
 */
function build() {
    return check("build for the models", "go", ["-C", "tsc", "build", "-pgo=off", "-o", compiler, "./cmd/tsc"]);
}

/** Remembers the run of a model that failed, unless one with the same mode is already waiting for a fix or a ticket. */
function addSeed(name, args) {
    const seeds = JSON.parse(readFileSync(seedsFile, "utf8"));
    if (seeds.some(s => s.model === name && s.args[2] === args[2] && !s.ticket)) return;
    seeds.push({ model: name, args });
    // One entry per line, as dprint formats it
    const lines = seeds.map(s => `    { "model": "${s.model}", "args": [${s.args.map(a => `"${a}"`).join(", ")}]${s.ticket ? `, "ticket": "${s.ticket}"` : ""} }`);
    writeFileSync(seedsFile, `[\n${lines.join(",\n")}\n]\n`);
    console.log(`      Added to models/seeds.json. See "Tests" in docs/agents/ts-static.md.`);
}

async function runModels(names) {
    const runs = names.flatMap(name => models[name].slice(1).map(args => ({ name, args, isSaved: false })));
    for (const { model, args, ticket } of JSON.parse(readFileSync(seedsFile, "utf8"))) {
        if (!names.includes(model)) continue;
        if (ticket) console.log(`known model ${model} seed ${args[0]}, see ticket ${ticket}`);
        else runs.push({ name: model, args, isSaved: true });
    }
    // Model 13 takes longest, so it starts first.
    runs.sort((a, b) => Number(b.name === "13") - Number(a.name === "13"));
    // Only a few at once, because they start many processes themselves.
    await Promise.all(Array.from({ length: 3 }, async () => {
        for (let run = runs.shift(); run; run = runs.shift()) {
            const { name, args, isSaved } = run;
            const title = ["model", name, ...args.slice(2), ...isSaved ? [`seed ${args[0]}`] : []].join(" ");
            const passed = await check(title, "node", [join(".scratch/ts-static/models", models[name][0]), compiler, ...args]);
            if (passed && isSaved) console.log(`      Its bug seems fixed. If a compiler test covers it, remove the entry from models/seeds.json.`);
            if (!passed && !isSaved) addSeed(name, args);
        }
    }));
}

if (mode === "quick") {
    await check("static tests", "go", ["-C", "tsc", "test", "-run=TestLocal/static", "./internal/testrunner"], summarizeTests);
    if (chosen.length && await build()) await runModels(chosen);
}
else {
    // Lint generates files if they are out of date, and deletes some of them first. Nothing else can compile during that time.
    await check("generated files", "npx", ["hereby", "generate"]);
    // The tests wait for the build, because Go compiles a package twice if two builds need it at the same time. Lint doesn't have
    // to wait, because it builds the compiler with the profile.
    const building = build();
    await Promise.all([
        building.then(() => check("Go tests", "go", ["-C", "tsc", "test", "-pgo=off", "./..."], summarizeTests)),
        check("lint", "npx", ["hereby", "lint"]),
        check("format", "npx", ["hereby", "check:format"]),
        building.then(built => built && runModels(Object.keys(models))),
    ]);
}
console.log(failures ? `${failures} check(s) failed` : "All checks passed");
process.exitCode = failures ? 1 : 0;
