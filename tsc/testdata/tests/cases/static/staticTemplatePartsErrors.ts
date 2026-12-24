type Address = `${string}:${bigint}`;
type Size = `${double}${"px" | "%"}`;

// Parts that no member has.
const three = ([host, port, more]: Address) => more;
const literal = ([a]: "auto") => a;
const none = ([a]: "auto" | "none") => a;
const nested = ([[n, unit, more]]: `${Size}!`) => more;
const single = ([a, b]: `${"fixed"}-${string}`) => b;
const defaulted = ([host, port, more = "x"]: Address) => more;

// Any string.
const letters = (text: string) => {
    const [a, b] = text;
    return a;
};
const union = ([a]: string | Address) => a;
const empty = ([]: string) => 1;
const inRecord = ({ text: [a] }: { text: string }) => a;
const list = (texts: string[]) => texts.map(([a]) => a);
const written = `${1}:${2}`;
const [x] = written;

// Texts that depend on a type parameter.
const generic = <T extends Address>(t: T) => {
    const [a] = t;
    return a;
};
const partly = <T extends string>([a]: `${T}:${bigint}`) => a;

// Undefined, and the types of parts.
const missing = ([a]: Address | undefined) => a;
const types = ([size, unit]: "auto" | Size) => {
    const a: double = size;
    const b: "px" | "%" = unit;
    const [c, d]: Address = "a:1";
    const e: bigint = c;
};
const initial = () => {
    const [n, text]: `${double}px` | `${double} ${string}` = "5px";
    const all: string = text;
};

// The same text whole and in parts.
const whole = ({ from, from: [host] }: { from: Address }) => host;

// `infer`
type Split<T> = T extends `${infer N extends bigint}${infer R}` ? [N, R] : never;
const split: Split<"12a"> = [1, "2a"];

export {};
