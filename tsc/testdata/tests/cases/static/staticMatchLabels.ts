// Functions fit by their current type. Where only this type tells two members apart, the test looks at the label.

type F = () => string;
type G = () => double;
type H = () => boolean;
const f: F = () => "f";
const g: G = () => 1.5;
const h: H = () => true;

const call = (v: F | G) => match(v, (s: F) => s() + "!", d => d() + 1.0);
console.log(call(f), call(g));
const stored: G = () => 1.0;
const fits = (v: F | (() => double)) => match(v, (d: () => double) => d(), rest => "other");
console.log(fits(stored), fits(f));

// The handler for the rest may need other labels.
const rest = (v: F | G | H) => match(v, (s: F) => s(), others => again(others));
const again = (v: G | H) => match(v, (b: H) => b(), d => d());
console.log(rest(f), rest(g), rest(h));
const two = (v: F | G | H) => match(v, (gh: H | G) => again(gh), s => s());
console.log(two(f), two(g), two(h));

// The results get labels too.
const results = (v: string | double) => match(v, (s: string) => f, d => g);
console.log(call(results("s")), call(results(1.0)));

// A function with fewer parameters also has the type of the other one.
type A = (() => string) | ((name: string) => string);
const named = (v: A) => match(v, (none: () => string) => none(), one => one("name"));
console.log(named(() => "none"), named(name => name));
const both = (v: A) => match(v, (one: (name: string) => string) => one("name"));
console.log(both(() => "none"), both(name => name));

export {};
