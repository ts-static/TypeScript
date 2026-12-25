// Several files can declare a class with the same name. A file that only uses its type doesn't import the class.

// @module: esnext

// @filename: email.ts
import { show } from "./show.js";
export class Email { constructor(public text: string) {} }
class Internal { constructor(public text: string) {} }
export const internal = new Internal("internal");
export const isEmail = <T>(v: T): boolean => match(v, (e: Email) => true, _ => false);
export const isInternal = <T extends string | Internal>(v: T, f: () => T): string => match(f(), (e: Internal) => new Internal("i").text + e.text, _ => "other");
// The two files need each other.
export const shown = show(new Email("shown"));

// @filename: other/email.ts
export class Email { constructor(public text: string) {} }

// @filename: show.ts
import type { Email } from "./email.js";
export function show(v: Email | string): string { return match(v, (e: Email) => `email ${e.text}`, s => s); }

// @filename: main.ts
import { Email, internal, isEmail, isInternal, shown } from "./email.js";
import { Email as Other } from "./other/email.js";
import { show } from "./show.js";

const which = (v: Email | Other | { text: string }) => match(v,
    (e: Email) => `first ${e.text}`,
    (e: Other) => `second ${e.text}`,
    r => `record ${r.text}`);
console.log(which(new Email("a")), which(new Other("b")), which({ text: "c" }));
console.log(isEmail(new Email("a")), isEmail(new Other("b")), isEmail({ text: "c" }));
console.log(show(new Email("d")), show("e"), shown);
console.log(match(internal, ({ text }) => text), isInternal("a", () => "b"), isInternal(internal, () => internal));
const maybe = (v: string | typeof internal) => match(v, (s: string) => s, i => i.text);
const inferred = (v: { text: string } | typeof internal) => match(v, (i: typeof internal) => "internal", _ => "record");
console.log(maybe(internal), inferred(internal), inferred({ text: "r" }));
