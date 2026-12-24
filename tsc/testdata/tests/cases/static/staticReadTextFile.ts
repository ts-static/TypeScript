// @module: esnext
// @noImplicitReferences: true
// @programArguments: config.json --verbose

// @filename: config.json
{ "name": "grün 😀" }

// @filename: program.ts
export {};

const show = (path: string): string => match(readTextFile(path), ({ message }: Error) => "Error: " + message, (text: string) => "Text: " + text);

console.log(commandLineArguments);
console.log(commandLineArguments.map(show).join("\n"));

// Failures
console.log(["missing.json", ".", "", "a\0b", "invalid-utf8.txt"].map(show).join("\n"));

// Decoding
const name = (text: string): string => match(JSON.parse(text), ({ name }: { name: string }) => name, _ => "no name");
console.log(match(readTextFile("config.json"), (_: Error) => "no file", (text: string) => name(text)));
