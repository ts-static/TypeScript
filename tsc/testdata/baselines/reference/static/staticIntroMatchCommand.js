//// [tests/cases/static/staticIntroMatchCommand.ts] ////

//// [staticIntroMatchCommand.ts]
// The playground's introduction shows this program.

const run = (words: string[]): string => match(words,
    (_: ["help"]) => "Commands: help, add, remove",
    ([_, item]: ["add", string]) => `Added ${item}`,
    ([_, ...items]: ["remove", ...string[]]) => `Removed ${items.length} items`,
    _ => "Unknown command");

console.log(run(["help"]));
console.log(run(["add", "tea"]));
console.log(run(["remove", "tea", "milk"]));
console.log(run(["add"]));


//// [staticIntroMatchCommand.js]
// The playground's introduction shows this program.
const run = (words) => words.length > 0 && words.length <= 1 && words["0"] === "help" ? ((_) => "Commands: help, add, remove")(words) : words.length > 1 && words.length <= 2 && words["0"] === "add" ? (([_, item]) => `Added ${item}`)(words) : words.length > 0 && words["0"] === "remove" ? (([_, ...items]) => `Removed ${BigInt(items.length)} items`)(words) : (_ => "Unknown command")(words);
console.log(run(["help"]));
console.log(run(["add", "tea"]));
console.log(run(["remove", "tea", "milk"]));
console.log(run(["add"]));
export {};
