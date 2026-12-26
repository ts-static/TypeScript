// Names the files of the tickets by their `Status:`, `Kind:` and `Part of:` lines, see "Names of tickets" in
// docs/agents/ts-static.md. Run it after every change to one of these lines.
//
//   node .scratch/ts-static/issue-names.mjs           renames the files
//   node .scratch/ts-static/issue-names.mjs --check   only prints what is wrong
import {
    existsSync,
    readdirSync,
    readFileSync,
    renameSync,
} from "node:fs";
import { join } from "node:path";

const directory = join(import.meta.dirname, "issues");
const statuses = { "done": "done", "resolved": "done", "wontfix": "rejected", "needs-triage": "open", "ready-for-agent": "open", "ready-for-human": "open", "needs-info": "open" };
const kinds = ["cleanup", "crash", "data-loss", "docs", "false-error", "false-type", "feature", "group", "incorrect-result"];
const pattern = /^(?:(?:open|done|rejected)-)?(?:\d+-part-)?(\d+)-(.*)\.md$/;

const problems = [], names = new Map();
for (const file of readdirSync(directory).filter(file => file.endsWith(".md"))) {
    const text = readFileSync(join(directory, file), "utf8");
    const read = name => text.match(new RegExp(`^${name}: *(.*)$`, "m"))?.[1].trim();
    const [, number, rest] = file.match(pattern) ?? [];
    const status = statuses[read("Status")], kind = read("Kind"), group = read("Part of")?.match(/\d+/)?.[0];
    if (!number || !status) {
        problems.push(`${file}: ${number ? "unknown status" : "no number"}`);
        continue;
    }
    if (status === "open" && !kinds.includes(kind)) {
        problems.push(`${file}: "Kind:" has to be one of ${kinds.join(", ")}`);
        continue;
    }
    // Only the names of open tickets contain these parts. The words of others can begin in the same way.
    const slug = file.startsWith("open-") ? rest.replace(/^undecided-/, "").replace(new RegExp(`^(?:${kinds.join("|")})-`), "") : rest;
    const pad = number => number.padStart(3, "0");
    const isOpen = status === "open";
    const name = [
        status,
        isOpen && group && `${pad(group)}-part`,
        pad(number),
        isOpen && read("Status") === "needs-triage" && "undecided",
        isOpen && kind,
        slug,
    ].filter(Boolean).join("-") + ".md";
    if (name === file) continue;
    if (names.has(name) || existsSync(join(directory, name))) problems.push(`${file}: ${name} exists already`);
    else names.set(name, file);
}

const isCheck = process.argv.includes("--check");
for (const [name, file] of names) {
    if (!isCheck) renameSync(join(directory, file), join(directory, name));
    console.log(`${file} -> ${name}`);
}
for (const problem of problems) console.error(problem);
if (problems.length || isCheck && names.size) process.exitCode = 1;
