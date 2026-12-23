// Every file is a module, also without `import` or `export`. A CommonJS module shares the runtime with the others.
// @module: nodenext

// @filename: first.mts
const name = "first";
console.log(name, new Error(name));

// @filename: values.mts
export const failed = (): string | Error => new Error("from another module");

// @filename: second.cts
import "./first.mjs";
import { failed } from "./values.mjs";
const name = "second";
const text = (v: string | Error) => match(v, (e: Error) => e.message, rest => rest);
console.log(name, text(failed()), text(new Error(name)), new ({ Error }.Error)("b"));
