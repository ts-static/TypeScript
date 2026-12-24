// A text fits a template literal type if there is some way to split it into the fixed texts and the inserted values.

type Px = `${double}px`;
const px = (d: double): Px => `${d}px`;
const isPx = (v: string) => match(v, (p: Px) => true, rest => false);
console.log("computed", isPx(px(1.5)), isPx(px(1e21)), isPx(px(-0.0)), isPx(px(0.0 / 0.0)), isPx(px(-1.0 / 0.0)));
console.log("written", isPx("1.50px"), isPx("007px"), isPx("+.5e-3px"), isPx("5.px"));
console.log("others", isPx("px"), isPx(" 1px"), isPx("0x10px"), isPx(".px"), isPx("1px "), isPx("1px\n"), isPx("1_0px"));
console.log("exponents", isPx("1E3px"), isPx("1.5e-7px"), isPx("2e+3px"), isPx("1e400px"), isPx("1epx"), isPx("1e1.5px"), isPx("e3px"));
const date: `${bigint}-${bigint}-${bigint}` = "2026-12-05";
const signs: `${bigint}`[] = ["+7", "007", "-0"];
console.log(date, signs);
const literals: Px[] = ["1.50px", "NaNpx", "-Infinitypx"];
console.log(literals);

// Several parts, with more than one way to split the text.
type Size = `${double}${"px" | "%"}`;
const size = (v: string) => match(v, (s: Size) => s, rest => "none");
console.log(size("50%"), size("50px"), size("50"));
const signed: `${double}${string}` = "-1a";
const powers: `${double}e${bigint}` = "1e21e5";
const split = (v: string) => match(v, (s: `${double}e${bigint}`) => "power", (s: `${double}${string}`) => "number", rest => "other");
console.log(split(powers), split("1e5"), split(signed), split("a1"));
const route = (v: string) => match(v,
    (post: `/users/${string}/posts/${bigint}`) => "post",
    (user: `/users/${string}`) => "user",
    rest => "none");
console.log(route("/users/1/posts/2"), route("/users/1/posts/x"), route("/users/"), route("/user"));

// The other types that can be inserted.
const version = (v: string) => match(v, (n: `v${bigint}`) => "bigint", (d: `v${decimal}`) => "decimal", (d: `v${double}`) => "double", (b: `v${boolean}`) => "boolean", rest => "other");
const price: decimal = 1.10;
const priced: `v${decimal}` = `v${price}`;
console.log(version("v1"), version(priced), version("vNaN"), version("vtrue"), version("vnull"));

// Characters with a meaning in regular expressions, line breaks, and characters outside of the basic plane.
const special = (v: string) => match(v, (s: `a.*[(/\\${string}$^|?+{1}`) => "special", (s: `😀\n${string}\u2028`) => "lines", rest => "other");
console.log(special("a.*[(/\\\r\n$^|?+{1}"), special("abb[(/\\$^|?+{1}"), special("😀\n1\n2\u2028"));

// Members of unions, and parts of values.
type Route = `/users/${string}` | `/posts/${bigint}`;
const kind = (v: Route | bigint) => match(v, (u: `/users/${string}`) => "user", (p: `/posts/${bigint}`) => "post", rest => rest + 1);
console.log(kind("/users/1"), kind("/posts/1"), kind(1));
const overlap = (v: `a${string}` | `${string}b`) => match(v, (s: `${string}b`) => "ends with b", rest => rest);
console.log(overlap("ab"), overlap("ac"), overlap("cb"));
const mixed = (v: string | undefined) => match(v, (s: "none" | `a${string}` | undefined) => "yes", rest => rest);
console.log(mixed("none"), mixed("ab"), mixed(undefined), mixed("b"));
const part = (v: { x: `a${string}` } | { x: `b${string}` } | { x: { toString: bigint } }) =>
    match(v, (o: { x: `a${string}` }) => "a", (o: { x: `b${string}` }) => "b", rest => "record");
console.log(part({ x: "a1" }), part({ x: "b1" }), part({ x: { toString: 1 } }));
const convertible = (v: `a${string}` | `b${string}` | { toString: bigint }) => match(v, (s: `a${string}`) => "a", (s: `b${string}`) => "b", rest => "record");
console.log(convertible("a1"), convertible("b1"), convertible({ toString: 1 }));
const list = (v: (string | bigint)[]) => match(v, (xs: `${bigint}`[]) => "numbers", rest => "other");
console.log(list(["1", "2"]), list(["1", 2]), list(["1", "a"]), list([]));
const json = (v: Json) => match(v, ({ id }: { id: `id-${string}` }) => id, (s: `${double}`) => "number in a text", rest => "other");
console.log(json({ id: "id-7" }), json({ id: "7" }), json({ id: 7 }), json("1.0"), json(1), json(null));
const generic = <T>(v: T) => match(v, (s: `a${string}`) => "a", rest => "other");
console.log(generic("ab"), generic("b"), generic(1), generic({ x: "ab" }));

// The same type written out converts in both directions.
type Shade = `${"light" | "dark"}-${"red" | "blue"}`;
const writtenOut = (s: Shade): "light-red" | "light-blue" | "dark-red" | "dark-blue" => s;
const withChoices = (s: "dark-red" | "dark-blue"): Shade => s;
const sizes = (xs: Size[]): (`${double}px` | `${double}%`)[] => xs;
console.log(writtenOut("light-blue"), withChoices("dark-red"), sizes(["1px", "2%"]));

export {};
