//// [tests/cases/static/staticMatchUses.ts] ////

//// [uses.ts]
const v = "s" satisfies string;
const showText = (s: string) => s;
const handlers = [showText];

const stored = match;
const list = [match];
const property = { match };
const passed = showText(match);
const parenthesized = (match)(v, (s: string) => s);
const optional = match?.(v, (s: string) => s);
const typeArguments = match<string, string>(v, (s: string) => s);
const nothing = match();

const name = match(v, showText);
const spread = match(v, ...handlers);
const noFunction = match(v, 1);
const noParameter = match(v, () => "a");
const twoParameters = match(v, (s: string, t: string) => s);
const optionalParameter = match(v, (s?: string) => s);
const defaultValue = match(v, (s = "a") => s);
const restParameter = match(v, (...s: string[]) => s);
const typeParameter = match(v, <T>(s: string) => s);

export {};
//// [own.ts]
// A module can have its own function with this name.
const match = (a: string, b: string) => a + b;
console.log(match("a", "b"));
const other = match;
export { match, other };
//// [script.ts]
const match = "a script can't, because its variables are global";


//// [uses.js]
const v = "s";
const showText = (s) => s;
const handlers = [showText];
const stored = match;
const list = [match];
const property = { match };
const passed = showText(match);
const parenthesized = (match)(v, (s) => s);
const optional = match?.(v, (s) => s);
const typeArguments = match(v, (s) => s);
const nothing = match();
const name = match(v, showText);
const spread = match(v, ...handlers);
const noFunction = match(v, 1n);
const noParameter = match(v, () => "a");
const twoParameters = match(v, (s, t) => s);
const optionalParameter = match(v, (s) => s);
const defaultValue = match(v, (s = "a") => s);
const restParameter = match(v, (...s) => s);
const typeParameter = match(v, (s) => s);
export {};
//// [own.js]
// A module can have its own function with this name.
const match = (a, b) => a + b;
console.log(match("a", "b"));
const other = match;
export { match, other };
//// [script.js]
"use strict";
const match = "a script can't, because its variables are global";
