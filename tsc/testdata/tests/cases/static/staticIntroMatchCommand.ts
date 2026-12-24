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
