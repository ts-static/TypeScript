//// [tests/cases/static/staticTemplateParts.ts] ////

//// [staticTemplateParts.ts]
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


//// [staticTemplateParts.js]
// An array pattern takes a text with a template literal type apart.
import { Class as __Class, console as __console, splitText as __splitText, toDecimal as __toDecimal } from "./ts-static-runtime.mjs";
// In handlers, other functions, `const` and `for...of`.
const read = (line) => /^\/users\/[^]*\/posts\/(?:[+-]?\d+)$/.test(line) ? ((p_1) => {
    const [user, post] = __convert_1(p_1);
    return `${user} wrote ${post + 1n}`;
})(line) : /^\/users\/[^]*$/.test(line) ? ((p_2) => {
    const [user] = __convert_2(p_2);
    return `user ${user}`;
})(line) : (rest => rest)(line);
__console.log(read("/users/ann/posts/7"), read("/users/ann/posts/x"), read("/"));
const address = "localhost:8080";
const [host, port] = __convert_3(address);
__console.log(host, port + 1n);
const addresses = ["a:1", "b:c:-02"];
console.log(addresses.map((p_3) => {
    const [h, p] = __convert_4(p_3);
    return ({ h, p });
}));
for (const [h, p] of __convert_5(addresses))
    __console.log(h, p);
const pairs = [[1n, "a:1"], [2n, "b:2"]];
for (const [i, [h]] of __convert_7(pairs))
    console.log(i, h);
// In records, optional properties, lists and default values.
const connect = (p_4) => {
    const { from: [host, port], to: [toHost, toPort] = __convert_10("nowhere:0"), name } = __convert_11(p_4);
    return __console.log(host, port, toHost, toPort, name);
};
connect({ from: "a:1", to: "b:2", name: "both" });
connect({ from: "a:1", name: "one" });
const firstOf = (p_5) => {
    const [[host] = __convert_14("none:0"), ...others] = __convert_15(p_5);
    return __console.log(host, others);
};
firstOf(addresses);
firstOf([]);
const standard = (p_6) => {
    const [host, port] = __convert_17(p_6 === void 0 ? "default:80" : p_6);
    return __console.log(host, port);
};
standard();
standard("own:81");
const skip = (p_7) => {
    const [, port] = __convert_18(p_7);
    return port;
};
const all = (p_8) => {
    const [...parts] = __convert_19(p_8);
    return parts;
};
const tail = (p_9) => {
    const [, ...parts] = __convert_20(p_9);
    return parts;
};
console.log(skip("a:1"), all("a:1"), tail("a:1"));
const lazy = (value) => /^[^]*:(?:[+-]?\d+)$/.test(value.from) ? ((p_10) => {
    const { from: [host, port] } = __convert_21(p_10);
    return `${host}, ${port}`;
})(value) : (rest => "none")(value);
__console.log(lazy({ from: "x:9" }), lazy({ from: "x" }));
const named = (address) => {
    const [host, port] = __convert_23(address);
    return { address, host, port };
};
console.log(named("a:1"));
// Each type of a part.
const types = (p_11) => {
    const [s, d, i, e, b, c, n] = __convert_24(p_11);
    return console.log([s, d, i, e, b, c, n], d / 2.0, i + 1n, n + i);
};
types("text,1.50,007,0.10000000000000000001,true,y,2");
types(",NaN,-3,+.5,false,x,1");
types(",-Infinity,+3,5.e2,false,x,1");
// Texts that can be split in several ways.
const strings = (p_12) => {
    const [a, b] = __convert_25(p_12);
    return [a, b];
};
const numbers = (p_13) => {
    const [n, rest] = __convert_26(p_13);
    return ({ n, rest });
};
const powers = (p_14) => {
    const [n, rest] = __convert_27(p_14);
    return ({ n, rest });
};
const choice = (p_15) => {
    const [a, b] = __convert_28(p_15);
    return [a, b];
};
const shortest = (p_16) => {
    const [a, b] = __convert_29(p_16);
    return [a, b];
};
const two = (p_17) => {
    const [a, b, c] = __convert_30(p_17);
    return ({ a, b, c });
};
console.log(strings("a-b-c"), numbers("12a"), numbers("-012"), powers("1.5e3e4"), powers("1e"), choice("abc"), shortest("xba"), shortest("xa"), two("ab12"));
// Numbers with an exponent. A number beyond the range of `double` becomes `Infinity`, but a `decimal` is exact.
const asDouble = (text) => /^(?:[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|NaN|[+-]?Infinity)px$/.test(text) ? ((p_18) => {
    const [n] = __convert_31(p_18);
    return `${n}`;
})(text) : (rest => "none")(text);
const asDecimal = (text) => /^(?:[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?)px$/.test(text) ? ((p_19) => {
    const [n] = __convert_32(p_19);
    return `${n}`;
})(text) : (rest => "none")(text);
const asBigint = (text) => /^(?:[+-]?\d+)px$/.test(text) ? ((p_20) => {
    const [n] = __convert_33(p_20);
    return `${n}`;
})(text) : (rest => "none")(text);
const exponents = ["1E3px", "1.50e-7px", "-2e+3px", "1e400px", "1epx", "1e1.5px"];
console.log(exponents.map(asDouble), exponents.map(asDecimal), exponents.map(asBigint));
console.log(numbers("1e3"), powers("1.5e-3e4"));
// Characters with a meaning in regular expressions, line breaks, and characters outside of the basic plane.
const special = (p_21) => {
    const [a, b] = __convert_34(p_21);
    return [a, b];
};
console.log(special("(😀\n)/\\\n$"));
// Unions: the first member that fits decides. A literal has no parts.
const size = (p_22) => {
    const [size, unit] = __convert_35(p_22);
    return ({ size, unit });
};
console.log(size("auto"), size("1.5px"), size("2 em"), size("2 px"));
const either = (p_23) => {
    const [a, b] = __convert_36(p_23);
    return [a, b];
};
console.log(either("a:1"), either([1n, 2n]));
const shade = (p_24) => {
    const [light, color] = __convert_37(p_24);
    return ({ light, color });
};
console.log(shade("light-red"), shade("dark-blue"));
const others = (s) => s === "light-red" ? ((_) => "the first")(s) : (rest => {
    const [light, color] = __convert_38(rest);
    return `${color} ${light}`;
})(s);
__console.log(others("light-red"), others("dark-red"));
const generic = (p_25) => {
    const [t, letter] = __convert_39(p_25);
    return ({ t, letter });
};
console.log(generic("y!b"));
const inPixels = (p_26) => {
    const [n, unit] = __convert_40(p_26);
    return unit === "px" ? n : n * 10.0;
};
const area = (p_27) => {
    const [width, height] = __convert_41(p_27);
    return inPixels(width) * inPixels(height);
};
const nested = (p_28) => {
    const [[w, unit], height] = __convert_42(p_28);
    return ({ w, unit, height });
};
console.log(area("2px 3%"), nested("2.50% 3px"));
const optional = (p_29) => {
    const [name, inner] = __convert_45(p_29);
    return /^(?:[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|NaN|[+-]?Infinity)px$/.test(inner) || /^(?:[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|NaN|[+-]?Infinity)%$/.test(inner) ? ((p_30) => {
        const [n] = __convert_44(p_30);
        return `${name} ${n}`;
    })(inner) : (rest => rest)(inner);
};
__console.log(optional("w=5px"), optional("w=auto"));
const deep = (p_31) => {
    const [[[n], second], last] = __convert_46(p_31);
    return ({ n, second, last });
};
console.log(deep("1px/a/b;4"));
const inner = (p_32) => {
    const [a, b] = __convert_49(p_32);
    return ({ a, b });
};
const outer = (p_33) => {
    const [name, i] = __convert_50(p_33);
    return ({ name, i, parts: inner(i) });
};
const apart = (p_34) => {
    const [name, [a, b]] = __convert_51(p_34);
    return ({ name, a, b });
};
console.log(outer("x=1/2"), outer("x=a!"), apart("x=1/2"), apart("x=a!"));
// The static type decides how a text is split.
const date = "2026-12-05";
const [year, month, day] = __convert_53(date);
const dashed = date;
const [before, after] = __convert_54(dashed);
console.log(year, month, day, before, after);
const writtenOut = "5%";
const [five] = __convert_55(writtenOut);
const choices = writtenOut;
const [, percent] = __convert_56(choices);
console.log(five, percent);
// `Json`, unions with other values, `===` and rest parameters.
const decode = (v) => typeof v === "object" && v !== null && !Array.isArray(v) && !(v instanceof __Class) && (typeof v.at === "string" && /^[^]*:(?:[+-]?\d+)$/.test(v.at)) ? ((p_35) => {
    const { at: [host, port] } = __convert_57(p_35);
    return `${host} at ${port}`;
})(__convert_59(v)) : (typeof v === "string" && /^(?:[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|NaN|[+-]?Infinity)px$/.test(v)) || (typeof v === "string" && /^(?:[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|NaN|[+-]?Infinity)%$/.test(v)) ? ((p_36) => {
    const [n, unit] = __convert_60(p_36);
    return `${n} ${unit}`;
})(v) : Array.isArray(v) && v.every(e => (typeof e === "string" && /^(?:[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|NaN|[+-]?Infinity)px$/.test(e)) || (typeof e === "string" && /^(?:[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|NaN|[+-]?Infinity)%$/.test(e))) ? ((sizes) => sizes.map((p_37) => {
    const [n] = __convert_61(p_37);
    return n;
}))(v) : (rest => "other")(v);
__console.log(decode({ at: "a:1" }), decode("5px"), decode(["5px", "6%"]), decode({ at: "a" }), decode(__toDecimal(1n)));
const mixed = (v) => typeof v === "string" ? ((p_38) => {
    const [host, port] = __convert_62(p_38);
    return host;
})(v) : (n => n + 1n)(v);
__console.log(mixed("a:1"), mixed(1n));
const compared = (s) => {
    if (s === "light-red")
        return s;
    const [light, color] = __convert_63(s);
    return { light, color };
};
console.log(compared("light-red"), compared("light-blue"));
const gathered = (...p_39) => {
    const [[host, port], n] = __convert_64(p_39);
    return ({ host, port, n });
};
console.log(gathered("a:3", 4n));
const byName = { x: "a:1" };
const { x: [found] = __convert_66("none:0"), y: [missing] = __convert_67("none:0") } = __convert_68(byName);
__console.log(found, missing);
// In generic code whose texts don't depend on the type parameter.
const both = (p_40) => {
    const { at: [host], value } = __convert_71(p_40);
    return [host, value];
};
console.log(both({ at: "a:1", value: 2n }), both({ at: "b:1", value: "c" }));
// A part with a method, and a conversion after the split.
const upper = (p_41) => {
    const [{ toUpperCase }, port] = __convert_73(p_41);
    return `${toUpperCase()} ${port}`;
};
console.log(upper("abc:1"));
const split = { n: 12n, r: "a" };
const letters = ["1", "2a"];
const exact = { n: __toDecimal(1.50), r: "x" };
const power = "e4x";
console.log(split, letters, exact, power);
function __convert_1(v) {
    return __splitText(v, /^\/users\/([^]*?)\/posts\/([+-]?\d+)$/, 2, [[0], [1, BigInt]]);
}
function __convert_2(v) {
    return __splitText(v, /^\/users\/([^]*?)$/, 1, [[0]]);
}
function __convert_3(v) {
    return __splitText(v, /^([^]*?):([+-]?\d+)$/, 2, [[0], [1, BigInt]]);
}
function __convert_4(v) {
    return __splitText(v, /^([^]*?):([+-]?\d+)$/, 2, [[0], [1, BigInt]]);
}
function __convert_5(v) {
    return v.map(__convert_6);
}
function __convert_6(v) {
    return __splitText(v, /^([^]*?):([+-]?\d+)$/, 2, [[0], [1, BigInt]]);
}
function __convert_7(v) {
    return v.map(__convert_8);
}
function __convert_8(v) {
    return v.map((e, i) => i === 1 ? __convert_9(e) : e);
}
function __convert_9(v) {
    return __splitText(v, /^([^]*?):([+-]?\d+)$/, 2, [[0], [1, BigInt]]);
}
function __convert_10(v) {
    return __splitText(v, /^([^]*?):([+-]?\d+)$/, 2, [[0], [1, BigInt]]);
}
function __convert_11(v) {
    return { from: __convert_12(v.from), ...(Object.hasOwn(v, "to") && { to: __convert_13(v.to) }), name: v.name };
}
function __convert_12(v) {
    return __splitText(v, /^([^]*?):([+-]?\d+)$/, 2, [[0], [1, BigInt]]);
}
function __convert_13(v) {
    return __splitText(v, /^([^]*?):([+-]?\d+)$/, 2, [[0], [1, BigInt]]);
}
function __convert_14(v) {
    return __splitText(v, /^([^]*?):([+-]?\d+)$/, 2, [[0], [1, BigInt]]);
}
function __convert_15(v) {
    return v.map((e, i) => i === 0 ? __convert_16(e) : e);
}
function __convert_16(v) {
    return __splitText(v, /^([^]*?):([+-]?\d+)$/, 2, [[0], [1, BigInt]]);
}
function __convert_17(v) {
    return __splitText(v, /^([^]*?):([+-]?\d+)$/, 2, [[0], [1, BigInt]]);
}
function __convert_18(v) {
    return __splitText(v, /^([^]*?):([+-]?\d+)$/, 2, [[0], [1, BigInt]]);
}
function __convert_19(v) {
    return __splitText(v, /^([^]*?):([+-]?\d+)$/, 2, [[0], [1, BigInt]]);
}
function __convert_20(v) {
    return __splitText(v, /^([^]*?):([+-]?\d+)$/, 2, [[0], [1, BigInt]]);
}
function __convert_21(v) {
    return { from: __convert_22(v.from) };
}
function __convert_22(v) {
    return __splitText(v, /^([^]*?):([+-]?\d+)$/, 2, [[0], [1, BigInt]]);
}
function __convert_23(v) {
    return __splitText(v, /^([^]*?):([+-]?\d+)$/, 2, [[0], [1, BigInt]]);
}
function __convert_24(v) {
    return __splitText(v, /^([^]*?),([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|NaN|[+-]?Infinity),([+-]?\d+),([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?),(false|true),(x|y),(1|2)$/, 7, [[0], [1, Number], [2, BigInt], [3, __toDecimal], [4, t => t === "true"], [5], [6, BigInt]]);
}
function __convert_25(v) {
    return __splitText(v, /^([^]*?)-([^]*?)$/, 2, [[0], [1]]);
}
function __convert_26(v) {
    return __splitText(v, /^([+-]?\d+)([^]*?)$/, 2, [[0, BigInt], [1]]);
}
function __convert_27(v) {
    return __splitText(v, /^([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|NaN|[+-]?Infinity)([^]*?)$/, 2, [[0, Number], [1]]);
}
function __convert_28(v) {
    return __splitText(v, /^(?:(a)(bc|c)|(ab)(bc))$/, 2, [[0], [1], [0], [1]]);
}
function __convert_29(v) {
    return __splitText(v, /^([^]*?)(a|ba)$/, 2, [[0], [1]]);
}
function __convert_30(v) {
    return __splitText(v, /^([^]*?)([^]*?)([+-]?\d+)$/, 3, [[0], [1], [2, BigInt]]);
}
function __convert_31(v) {
    return __splitText(v, /^([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|NaN|[+-]?Infinity)px$/, 1, [[0, Number]]);
}
function __convert_32(v) {
    return __splitText(v, /^([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?)px$/, 1, [[0, __toDecimal]]);
}
function __convert_33(v) {
    return __splitText(v, /^([+-]?\d+)px$/, 1, [[0, BigInt]]);
}
function __convert_34(v) {
    return __splitText(v, /^\(([^]*?)\)\/([^]*?)\u000a\$$/, 2, [[0], [1]]);
}
function __convert_35(v) {
    return __splitText(v, /^(?:auto|([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|NaN|[+-]?Infinity)px|([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|NaN|[+-]?Infinity) ([^]*?))$/, 2, [[0, Number], [0, Number], [1]]);
}
function __convert_36(v) {
    return typeof v === "string" ? __splitText(v, /^([^]*?):([+-]?\d+)$/, 2, [[0], [1, BigInt]]) : v;
}
function __convert_37(v) {
    return __splitText(v, /^(light|dark)-(red|blue)$/, 2, [[0], [1]]);
}
function __convert_38(v) {
    return __splitText(v, /^(?:(light)-(blue)|(dark)-(red|blue))$/, 2, [[0], [1], [0], [1]]);
}
function __convert_39(v) {
    return __splitText(v, /^(x|y)!(a|b)$/, 2, [[0], [1]]);
}
function __convert_40(v) {
    return __splitText(v, /^([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|NaN|[+-]?Infinity)(px|%)$/, 2, [[0, Number], [1]]);
}
function __convert_41(v) {
    return __splitText(v, /^((?:[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|NaN|[+-]?Infinity)(?:px|%)) ((?:[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|NaN|[+-]?Infinity)(?:px|%))$/, 2, [[0], [1]]);
}
function __convert_42(v) {
    return __splitText(v, /^((?:[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|NaN|[+-]?Infinity)(?:px|%)) ((?:[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|NaN|[+-]?Infinity)(?:px|%))$/, 2, [[0, __convert_43], [1]]);
}
function __convert_43(v) {
    return __splitText(v, /^([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|NaN|[+-]?Infinity)(px|%)$/, 2, [[0, Number], [1]]);
}
function __convert_44(v) {
    return __splitText(v, /^([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|NaN|[+-]?Infinity)(px|%)$/, 2, [[0, Number], [1]]);
}
function __convert_45(v) {
    return __splitText(v, /^([^]*?)=((?:[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|NaN|[+-]?Infinity)(?:px|%)|auto)$/, 2, [[0], [1]]);
}
function __convert_46(v) {
    return __splitText(v, /^((?:(?:[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|NaN|[+-]?Infinity)(?:px|%))\/(?:[^]*?));([+-]?\d+)$/, 2, [[0, __convert_47], [1, BigInt]]);
}
function __convert_47(v) {
    return __splitText(v, /^((?:[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|NaN|[+-]?Infinity)(?:px|%))\/([^]*?)$/, 2, [[0, __convert_48], [1]]);
}
function __convert_48(v) {
    return __splitText(v, /^([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|NaN|[+-]?Infinity)(px|%)$/, 2, [[0, Number], [1]]);
}
function __convert_49(v) {
    return __splitText(v, /^(?:([+-]?\d+)\/([+-]?\d+)|([^]*?)!)$/, 2, [[0, BigInt], [1, BigInt], [0]]);
}
function __convert_50(v) {
    return __splitText(v, /^([^]*?)=((?:[+-]?\d+)\/(?:[+-]?\d+)|(?:[^]*?)!)$/, 2, [[0], [1]]);
}
function __convert_51(v) {
    return __splitText(v, /^([^]*?)=((?:[+-]?\d+)\/(?:[+-]?\d+)|(?:[^]*?)!)$/, 2, [[0], [1, __convert_52]]);
}
function __convert_52(v) {
    return __splitText(v, /^(?:([+-]?\d+)\/([+-]?\d+)|([^]*?)!)$/, 2, [[0, BigInt], [1, BigInt], [0]]);
}
function __convert_53(v) {
    return __splitText(v, /^([+-]?\d+)-([+-]?\d+)-([+-]?\d+)$/, 3, [[0, BigInt], [1, BigInt], [2, BigInt]]);
}
function __convert_54(v) {
    return __splitText(v, /^([^]*?)-([^]*?)$/, 2, [[0], [1]]);
}
function __convert_55(v) {
    return __splitText(v, /^([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|NaN|[+-]?Infinity)%$/, 1, [[0, Number]]);
}
function __convert_56(v) {
    return __splitText(v, /^([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|NaN|[+-]?Infinity)(%)$/, 2, [[0, Number], [1]]);
}
function __convert_57(v) {
    return { at: __convert_58(v.at) };
}
function __convert_58(v) {
    return __splitText(v, /^([^]*?):([+-]?\d+)$/, 2, [[0], [1, BigInt]]);
}
function __convert_59(v) {
    return { at: v.at };
}
function __convert_60(v) {
    return __splitText(v, /^([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|NaN|[+-]?Infinity)(px|%)$/, 2, [[0, Number], [1]]);
}
function __convert_61(v) {
    return __splitText(v, /^([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|NaN|[+-]?Infinity)(px|%)$/, 2, [[0, Number], [1]]);
}
function __convert_62(v) {
    return __splitText(v, /^([^]*?):([+-]?\d+)$/, 2, [[0], [1, BigInt]]);
}
function __convert_63(v) {
    return __splitText(v, /^(?:(light)-(blue)|(dark)-(red|blue))$/, 2, [[0], [1], [0], [1]]);
}
function __convert_64(v) {
    return v.map((e, i) => i === 0 ? __convert_65(e) : e);
}
function __convert_65(v) {
    return __splitText(v, /^([^]*?):([+-]?\d+)$/, 2, [[0], [1, BigInt]]);
}
function __convert_66(v) {
    return __splitText(v, /^(?:([^]*?):([+-]?\d+)|none:0)$/, 2, [[0], [1, BigInt]]);
}
function __convert_67(v) {
    return __splitText(v, /^(?:([^]*?):([+-]?\d+)|none:0)$/, 2, [[0], [1, BigInt]]);
}
function __convert_68(v) {
    return { ...(Object.hasOwn(v, "x") && { x: __convert_69(v.x) }), ...(Object.hasOwn(v, "y") && { y: __convert_70(v.y) }) };
}
function __convert_69(v) {
    return __splitText(v, /^(?:([^]*?):([+-]?\d+)|none:0)$/, 2, [[0], [1, BigInt]]);
}
function __convert_70(v) {
    return __splitText(v, /^(?:([^]*?):([+-]?\d+)|none:0)$/, 2, [[0], [1, BigInt]]);
}
function __convert_71(v) {
    return { at: __convert_72(v.at), value: v.value };
}
function __convert_72(v) {
    return __splitText(v, /^([^]*?):([+-]?\d+)$/, 2, [[0], [1, BigInt]]);
}
function __convert_73(v) {
    return __splitText(v, /^([^]*?):([+-]?\d+)$/, 2, [[0, __convert_74], [1, BigInt]]);
}
function __convert_74(v) {
    return { toUpperCase: __bind_1(v, "toUpperCase") };
}
function __bind_1(v, name) {
    const f = v?.[name];
    return f === void 0 || Object.hasOwn(v, name) ? f : f.bind(v);
}
//// [ts-static-runtime.mjs]
// The runtime of ts-static. All files of a program share it, so that they recognise each other's values.

// All classes extend this one, also those of the program. So `v instanceof Class` tells their values apart from records.
export class Class {}

// An expected failure. Unlike an error of JavaScript, it has no stack trace.
export class Error extends Class {
    constructor(message) {
        super();
        this.message = message;
    }
}

// An exact number: `digits` times ten to the power of `exponent`. The digits are a whole number that doesn't end in a zero,
// so equal numbers have equal fields.
export class decimal extends Class {
    constructor(digits, exponent) {
        super();
        this.digits = digits;
        this.exponent = exponent;
    }
    // Writes the number as JavaScript does, but with every digit.
    toString() {
        const sign = this.digits.startsWith("-") ? "-" : "";
        const digits = this.digits.slice(sign.length);
        const point = BigInt(digits.length) + this.exponent;
        if (point <= -6n || point > 21n) {
            const fraction = digits.length > 1 ? "." + digits.slice(1) : "";
            return `${sign}${digits[0]}${fraction}e${point > 0n ? "+" : ""}${point - 1n}`;
        }
        const length = Number(point);
        if (length <= 0) return `${sign}0.${"0".repeat(-length)}${digits}`;
        return sign + (length < digits.length ? `${digits.slice(0, length)}.${digits.slice(length)}` : digits.padEnd(length, "0"));
    }
    [Symbol.for("nodejs.util.inspect.custom")](depth, options) {
        return options.stylize(this.toString(), "number");
    }
}

// Compares the contents of two values. A missing property equals `undefined`, and `NaN` equals itself. `parts` has functions that
// compare certain properties or elements, and `rest` compares all others. They don't apply to classes.
export function equal(a, b, parts = {}, rest = (a, b) => equal(a, b)) {
    if (a === b || a !== a && b !== b) return true;
    if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false;
    const equalPart = (key, x, y) => (Object.hasOwn(parts, key) ? parts[key] : rest)(x, y);
    if (Array.isArray(a) || Array.isArray(b)) {
        return Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((x, i) => equalPart(i, x, b[i]));
    }
    // Some records have no prototype, so it only matters for classes.
    if (a instanceof Class || b instanceof Class) {
        return Object.getPrototypeOf(a) === Object.getPrototypeOf(b) && Object.keys(a).every(key => equal(a[key], b[key]));
    }
    return Object.keys(a).every(key => equalPart(key, a[key], Object.hasOwn(b, key) ? b[key] : undefined)) &&
        Object.keys(b).every(key => b[key] === undefined || Object.hasOwn(a, key));
}

// Compares a value with one whose number was written as a literal, which is compared as a number of the value's type. `exact` is
// the `decimal` if the literal is rounded. If `type` is given, only numbers of this JavaScript type come from literals.
export function equalLiteral(value, literal, exact, type = typeof literal) {
    const isBigInt = typeof literal === "bigint";
    if (typeof literal !== type || !isBigInt && !Number.isFinite(literal)) return equal(value, literal);
    if (value instanceof decimal) return equal(value, exact ?? toDecimal(literal));
    return isBigInt && typeof value === "number" ? value == literal : value === literal;
}

// Converts a `bigint`, a finite number or the text of a number, which can also be written as `+1`, `1.` or `.5`.
export function toDecimal(value) {
    const [, sign, whole, fraction = "", exponent = "0"] = /^\+?(-?)(\d*)(?:\.(\d*))?(?:[eE]([-+]?\d+))?$/.exec(String(value));
    const digits = whole + fraction;
    let start = 0, end = digits.length;
    while (start < end && digits[start] === "0") start++;
    while (end > start && digits[end - 1] === "0") end--;
    if (start === end) return new decimal("0", 0n);
    return new decimal(sign + digits.slice(start, end), BigInt(exponent) + BigInt(whole.length - end));
}

// Returns a number that is less than, equal to or greater than 0, like the order of two `decimal` values. It never writes out the
// digits that an exponent stands for.
export function compare(a, b) {
    const sign = value => value.digits === "0" ? 0 : value.digits.startsWith("-") ? -1 : 1;
    const signOfA = sign(a);
    if (signOfA !== sign(b)) return signOfA - sign(b);
    if (signOfA === 0) return 0;
    const start = signOfA < 0 ? 1 : 0;
    const digitsOfA = a.digits.slice(start), digitsOfB = b.digits.slice(start);
    // The places of the first digits decide, and after that the digits themselves, which are compared from the left as texts.
    const pointOfA = BigInt(digitsOfA.length) + a.exponent, pointOfB = BigInt(digitsOfB.length) + b.exponent;
    if (pointOfA !== pointOfB) return pointOfA < pointOfB ? -signOfA : signOfA;
    return digitsOfA === digitsOfB ? 0 : digitsOfA < digitsOfB ? -signOfA : signOfA;
}

// Splits a text for an array pattern. `parts` has the index of a part for each group of the regular expression, and a function
// that reads the part from its text.
export function splitText(text, pattern, length, parts) {
    const result = new Array(length).fill(undefined);
    const groups = pattern.exec(text);
    parts.forEach(([index, read], i) => {
        const group = groups[i + 1];
        if (group !== undefined) result[index] = read === undefined ? group : read(group);
    });
    return result;
}

// Used if the first of several values can be a text with a `%`, which JavaScript would take as a format.
export const console = {
    log(...values) {
        if (typeof values[0] === "string") values.unshift("%s");
        globalThis.console.log(...values);
    },
};

export const JSON = {
    parse(text) {
        try {
            return globalThis.JSON.parse(text, (key, value, context) => typeof value === "number" ? toDecimal(context.source) : value);
        }
        catch (error) {
            // Everything else is a panic, such as valid JSON that is nested too deeply.
            if (error instanceof SyntaxError) return new Error(error.message);
            throw error;
        }
    },
};

export function toDouble(value) {
    return Number(`${value.digits}e${value.exponent}`);
}

const maximumDigits = 1_000_000n;

// The exponent can be so large that the result wouldn't fit into memory, so its size is checked first.
export function toBigint(value) {
    const sign = value.digits.startsWith("-") ? "-" : "";
    const digits = value.digits.slice(sign.length);
    const length = BigInt(digits.length) + value.exponent;
    if (length > maximumDigits) return new Error(`A bigint can't be made from a number with more than ${maximumDigits} digits`);
    if (length < 0n) return 0n;
    const whole = digits.slice(0, Number(length)).padEnd(Number(length), "0");
    const rounded = BigInt(whole) + (digits[Number(length)] >= "5" ? 1n : 0n);
    return sign ? -rounded : rounded;
}

// Only Node.js has files and arguments. The rest of the runtime also works elsewhere.
export const commandLineArguments = globalThis.process?.argv.slice(2) ?? [];

export function readTextFile(path) {
    let bytes;
    try {
        bytes = process.getBuiltinModule("node:fs").readFileSync(path);
    }
    catch (error) {
        return new Error(error.message);
    }
    try {
        return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    }
    catch {
        return new Error(`'${path}' is not a UTF-8 text file, or it is too large`);
    }
}
