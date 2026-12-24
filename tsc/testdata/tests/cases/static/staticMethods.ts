// Reading a method without calling it gives a function bound to its value.

// @module: esnext

export {};

const s = "abc";
const getName = (): string => { console.log("getName"); return "name"; };

// Calls are emitted as they are.
console.log(s.toUpperCase(), getName().toUpperCase(), (s.toUpperCase)(), s["toUpperCase"]());

// Properties
const upper = s.toUpperCase;
console.log(upper(), upper());
const once = getName().toUpperCase;
console.log(once(), once());
console.log((s.toUpperCase satisfies () => string)());
console.log([s.toUpperCase, "x".toUpperCase].length);
const run = (f: () => string): string => f();
console.log(run(s.toUpperCase), run(s["toUpperCase"]), run((s.toUpperCase)));

// Optional chains
const maybe = (v?: string): string => (v?.toUpperCase ?? (() => "none"))();
console.log(maybe("abc"), maybe());
const nested = (r?: { name: string; }): string => (r?.name.toUpperCase ?? (() => "none"))();
console.log(nested({ name: "abc" }), nested());
console.log(((v?: string) => v?.toUpperCase())("abc"));

// Variables
const { toUpperCase } = s;
const { toUpperCase: renamed } = getName();
console.log(toUpperCase(), renamed());
const { "toUpperCase": quoted, "0": first = "none" } = s;
console.log(quoted(), first);
const { name: { toUpperCase: ofName }, age } = { name: "abc", age: 3 };
console.log(ofName(), age);
const { name: { toUpperCase: ofOther }, ...others } = { name: "abc", age: 3, size: 1.5 };
console.log(ofOther(), others);
const [{ toUpperCase: ofFirst }, second] = ["abc", "def"] as const;
console.log(ofFirst(), second);
const names: string[] = ["abc", "def", "ghi"];
const [{ toUpperCase: ofElement } = "none", other = "none", ...rest] = names;
console.log(ofElement(), other, rest);
const [{ toUpperCase: ofCharacter } = "none", character = "none"] = [..."😀bc"];
console.log(ofCharacter(), character);

// Missing values and default values
const withDefault = ({ name: { toUpperCase } = "none" }: { name?: string; }): string => toUpperCase();
console.log(withDefault({ name: "abc" }), withDefault({}));
const dictionary: { [key: string]: string; } = { a: "abc" };
const { a: { toUpperCase: ofKey } = "none", b: { toUpperCase: ofMissing } = "none", c = "none" } = dictionary;
console.log(ofKey(), ofMissing(), c);

// Parameters
const parameter = ({ toUpperCase }: string): string => toUpperCase();
const parameterWithDefault = ({ toUpperCase }: string = "none"): string => toUpperCase();
function declared([{ toUpperCase }]: [string]): string { return toUpperCase(); }
console.log(parameter("abc"), parameterWithDefault(), parameterWithDefault("abc"), declared(["abc"]));
const matched = (v: string | null): string => match(v, (_: null) => "null", ({ toUpperCase }: string) => toUpperCase());
console.log(matched("abc"), matched(null));

// Loops
for (const { toUpperCase } of names) console.log(toUpperCase());
for (const { toUpperCase } of "ab") console.log(toUpperCase());
const pairs: [string, bigint][] = [["abc", 1]];
for (const [{ toUpperCase }, n] of pairs) console.log(toUpperCase(), n);

// Keys
const byKey = (v: string, key: "toUpperCase"): () => string => v[key];
console.log(byKey("abc", "toUpperCase")());
const { ["toUpperCase"]: computed } = s;
console.log(computed());

// Parts of an `Error`
const { message: { toUpperCase: ofMessage } } = new Error("abc");
console.log(ofMessage());
