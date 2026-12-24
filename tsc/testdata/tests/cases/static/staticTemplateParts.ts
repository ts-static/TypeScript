// An array pattern takes a text with a template literal type apart.

type Address = `${string}:${bigint}`;
type Connection = { from: Address; to?: Address; name: string };

// In handlers, other functions, `const` and `for...of`.
const read = (line: string) => match(line,
    ([user, post]: `/users/${string}/posts/${bigint}`) => `${user} wrote ${post + 1}`,
    ([user]: `/users/${string}`) => `user ${user}`,
    rest => rest);
console.log(read("/users/ann/posts/7"), read("/users/ann/posts/x"), read("/"));
const address: Address = "localhost:8080";
const [host, port] = address;
console.log(host, port + 1);
const addresses: Address[] = ["a:1", "b:c:-02"];
console.log(addresses.map(([h, p]) => ({ h, p })));
for (const [h, p] of addresses) console.log(h, p);
const pairs: [bigint, Address][] = [[1, "a:1"], [2, "b:2"]];
for (const [i, [h]] of pairs) console.log(i, h);

// In records, optional properties, lists and default values.
const connect = ({ from: [host, port], to: [toHost, toPort] = "nowhere:0", name }: Connection) => console.log(host, port, toHost, toPort, name);
connect({ from: "a:1", to: "b:2", name: "both" });
connect({ from: "a:1", name: "one" });
const firstOf = ([[host] = "none:0", ...others]: Address[]) => console.log(host, others);
firstOf(addresses);
firstOf([]);
const standard = ([host, port]: Address = "default:80") => console.log(host, port);
standard();
standard("own:81");
const skip = ([, port]: Address) => port;
const all = ([...parts]: Address) => parts;
const tail = ([, ...parts]: Address) => parts;
console.log(skip("a:1"), all("a:1"), tail("a:1"));
const lazy = (value: { from: string }) => match(value, ({ from: [host, port] }: { from: Address }) => `${host}, ${port}`, rest => "none");
console.log(lazy({ from: "x:9" }), lazy({ from: "x" }));
const named = (address: Address) => {
    const [host, port] = address;
    return { address, host, port };
};
console.log(named("a:1"));

// Each type of a part.
const types = ([s, d, i, e, b, c, n]: `${string},${double},${bigint},${decimal},${boolean},${"x" | "y"},${1 | 2}`) => console.log([s, d, i, e, b, c, n], d / 2.0, i + 1, n + i);
types("text,1.50,007,0.10000000000000000001,true,y,2");
types(",NaN,-3,+.5,false,x,1");
types(",-Infinity,+3,5.e2,false,x,1");

// Texts that can be split in several ways.
const strings = ([a, b]: `${string}-${string}`) => [a, b];
const numbers = ([n, rest]: `${bigint}${string}`) => ({ n, rest });
const powers = ([n, rest]: `${double}${string}`) => ({ n, rest });
const choice = ([a, b]: `${"a" | "ab"}${"bc" | "c"}`) => [a, b];
const shortest = ([a, b]: `${string}${"a" | "ba"}`) => [a, b];
const two = ([a, b, c]: `${string}${string}${bigint}`) => ({ a, b, c });
console.log(strings("a-b-c"), numbers("12a"), numbers("-012"), powers("1.5e3e4"), powers("1e"), choice("abc"), shortest("xba"), shortest("xa"), two("ab12"));

// Numbers with an exponent. A number beyond the range of `double` becomes `Infinity`, but a `decimal` is exact.
const asDouble = (text: string) => match(text, ([n]: `${double}px`) => `${n}`, rest => "none");
const asDecimal = (text: string) => match(text, ([n]: `${decimal}px`) => `${n}`, rest => "none");
const asBigint = (text: string) => match(text, ([n]: `${bigint}px`) => `${n}`, rest => "none");
const exponents = ["1E3px", "1.50e-7px", "-2e+3px", "1e400px", "1epx", "1e1.5px"];
console.log(exponents.map(asDouble), exponents.map(asDecimal), exponents.map(asBigint));
console.log(numbers("1e3"), powers("1.5e-3e4"));

// Characters with a meaning in regular expressions, line breaks, and characters outside of the basic plane.
const special = ([a, b]: `(${string})/${string}\n$`) => [a, b];
console.log(special("(😀\n)/\\\n$"));

// Unions: the first member that fits decides. A literal has no parts.
const size = ([size, unit]: "auto" | `${double}px` | `${double} ${string}`) => ({ size, unit });
console.log(size("auto"), size("1.5px"), size("2 em"), size("2 px"));
const either = ([a, b]: Address | bigint[]) => [a, b];
console.log(either("a:1"), either([1, 2]));

// Choices are parts, also after `match` has ruled some of them out, and if there is nothing else.
type Shade = `${"light" | "dark"}-${"red" | "blue"}`;
const shade = ([light, color]: Shade) => ({ light, color });
console.log(shade("light-red"), shade("dark-blue"));
const others = (s: Shade) => match(s, (_: "light-red") => "the first", rest => {
    const [light, color] = rest;
    return `${color} ${light}`;
});
console.log(others("light-red"), others("dark-red"));
type Of<T extends string> = `${T}!${"a" | "b"}`;
const generic = ([t, letter]: Of<"x" | "y">) => ({ t, letter });
console.log(generic("y!b"));

// A template inside a template is one part.
type Size = `${double}${"px" | "%"}`;
type Pair = `${Size} ${Size}`;
const inPixels = ([n, unit]: Size) => unit === "px" ? n : n * 10.0;
const area = ([width, height]: Pair) => inPixels(width) * inPixels(height);
const nested = ([[w, unit], height]: Pair) => ({ w, unit, height });
console.log(area("2px 3%"), nested("2.50% 3px"));
const optional = ([name, inner]: `${string}=${Size | "auto"}`) => match(inner, ([n]: Size) => `${name} ${n}`, rest => rest);
console.log(optional("w=5px"), optional("w=auto"));
const deep = ([[[n], second], last]: `${`${Size}/${string}`};${bigint}`) => ({ n, second, last });
console.log(deep("1px/a/b;4"));
type Inner = `${bigint}/${bigint}` | `${string}!`;
const inner = ([a, b]: Inner) => ({ a, b });
const outer = ([name, i]: `${string}=${Inner}`) => ({ name, i, parts: inner(i) });
const apart = ([name, [a, b]]: `${string}=${Inner}`) => ({ name, a, b });
console.log(outer("x=1/2"), outer("x=a!"), apart("x=1/2"), apart("x=a!"));

// The static type decides how a text is split.
const date: `${bigint}-${bigint}-${bigint}` = "2026-12-05";
const [year, month, day] = date;
const dashed: `${string}-${string}` = date;
const [before, after] = dashed;
console.log(year, month, day, before, after);
const writtenOut: `${double}px` | `${double}%` = "5%";
const [five] = writtenOut;
const choices: Size = writtenOut;
const [, percent] = choices;
console.log(five, percent);

// `Json`, unions with other values, `===` and rest parameters.
const decode = (v: Json) => match(v,
    ({ at: [host, port] }: { at: Address }) => `${host} at ${port}`,
    ([n, unit]: Size) => `${n} ${unit}`,
    (sizes: Size[]) => sizes.map(([n]) => n),
    rest => "other");
console.log(decode({ at: "a:1" }), decode("5px"), decode(["5px", "6%"]), decode({ at: "a" }), decode(1));
const mixed = (v: Address | bigint) => match(v, ([host, port]: Address) => host, n => n + 1);
console.log(mixed("a:1"), mixed(1));
const compared = (s: Shade) => {
    if (s === "light-red") return s;
    const [light, color] = s;
    return { light, color };
};
console.log(compared("light-red"), compared("light-blue"));
const gathered = (...[[host, port], n]: [Address, bigint]) => ({ host, port, n });
console.log(gathered("a:3", 4));
const byName: { [key: string]: Address } = { x: "a:1" };
const { x: [found] = "none:0", y: [missing] = "none:0" } = byName;
console.log(found, missing);

// In generic code whose texts don't depend on the type parameter.
const both = <T>({ at: [host], value }: { at: Address; value: T }): [string, T] => [host, value];
console.log(both({ at: "a:1", value: 2 }), both({ at: "b:1", value: "c" }));

// A part with a method, and a conversion after the split.
const upper = ([{ toUpperCase }, port]: Address) => `${toUpperCase()} ${port}`;
console.log(upper("abc:1"));

// `infer` gives a number as many digits as possible.
type Split<T> = T extends `${infer N extends bigint}${infer R}` ? { n: N; r: R } : never;
const split: Split<"12a"> = { n: 12, r: "a" };
type Letters<T> = T extends `${infer A}${infer R}` ? [A, R] : never;
const letters: Letters<"12a"> = ["1", "2a"];
type Exact<T> = T extends `${infer N extends decimal}${infer R}` ? { n: N; r: R } : never;
const exact: Exact<"1.50x"> = { n: 1.50, r: "x" };
type Power<T> = T extends `${infer N extends double}${infer R}` ? R : never;
const power: Power<"1.5e-3e4x"> = "e4x";
console.log(split, letters, exact, power);

export {};
