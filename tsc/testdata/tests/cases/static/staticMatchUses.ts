// `match` can only be called, with handlers that are functions with one parameter.
// @filename: uses.ts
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
// @filename: own.ts
// A module can have its own function with this name.
const match = (a: string, b: string) => a + b;
console.log(match("a", "b"));
const other = match;
export { match, other };
// @filename: script.ts
const match = "a script can't, because its variables are global";
