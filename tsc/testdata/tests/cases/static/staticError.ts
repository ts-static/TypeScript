// `Error` is a kind of its own, and is shared by all files.

// @filename: /.src/lib/files.ts
export type Config = { [key: string]: string };
export const read = (name: string): string | Error => name === "missing" ? new Error("no such file") : "text of " + name;
export const load = (name: string): Config | Error => name === "missing" ? new Error("no such file") : { message: "x", name };
export const describe = (v: Config | Error) => match(v, (e: Error) => "error " + e.message, (c: Config) => "config " + (c["message"] ?? "undefined"));

// @filename: /.src/main.ts
import { read, load, describe, type Config } from "./lib/files.js";

const show = (v: string | Error) => match(v, (s: string) => s, ({ message }: Error) => "error: " + message);
console.log(show(read("a")), show(read("missing")));

// Another file created the error, or the test.
console.log(match(load("missing"), (e: Error) => e.message, (c: Config) => "config"));
console.log(describe(new Error("local")), describe(load("a")), describe({ message: "y" }));

// Next to a record with the same members, whichever comes first.
type Message = { message: string };
const recordFirst = (v: Message | Error) => match(v, (m: Message) => "record " + m.message, rest => "error " + rest.message);
const errorFirst = (v: Error | Message) => match(v, (e: Error) => "error " + e.message, rest => "record " + rest.message);
for (const v of [new Error("a"), { message: "b" }]) console.log(recordFirst(v), errorFirst(v));
const byPattern = (v: Error | { size: double }) => match(v, ({ message }) => message, ({ size }) => "size");
console.log(byPattern(new Error("c")), byPattern({ size: 1.0 }));

// With other kinds.
type Any = null | undefined | boolean | bigint | double | string | string[] | Error | { message: string };
const kind = (v: Any) => match(v,
    (_: null) => "null", (_: undefined) => "undefined", (_: string[]) => "array", (_: Error) => "error",
    (_: { message: string }) => "record", (_: string) => "string", _ => "other");
const values: Any[] = [null, undefined, true, 1, 1.5, "s", ["a"], new Error("e"), { message: "r" }];
console.log(values.length, kind(null), kind(undefined), kind(true), kind(["a"]), kind(new Error("e")), kind({ message: "r" }), kind("s"));

// Conversions leave an error as it is, also next to a record that loses a property.
const inner: { v: { x: double } | Error; list: (Error | { x: double })[] } = (() => {
    const point: { x: double; y: double } | Error = { x: 1.0, y: 2.0 };
    const items: ({ x: double; y: double } | Error)[] = [point, new Error("in a list")];
    return { v: new Error("in a record"), list: items };
})();
console.log(inner);

// In generic code, the contents decide.
const isError = <T,>(v: T) => match(v, (_: Error) => true, _ => false);
const isRecord = <T,>(v: T) => match(v, (_: Message) => true, _ => false);
console.log(isError(new Error("a")), isError({ message: "a" }), isError("a"), isError(null));
console.log(isRecord(new Error("a")), isRecord({ message: "a" }), isRecord("a"), isRecord(null));
const orElse = <T,>(v: T | Error, other: T): T => match(v, (_: Error) => other, rest => rest);
console.log(orElse<string>(new Error("a"), "other"), orElse<string>("value", "other"));

// The class is a value.
const Failure = Error;
const classes = { Error, other: Error };
console.log(new Failure("a"), new classes.Error("b"), new classes.other("c"));

// A name of the program doesn't clash with the runtime.
const __Error = "mine";
console.log(__Error);
const shadowed = (Error: (text: string) => string) => Error("text");
console.log(shadowed(text => text));
