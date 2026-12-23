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

// The current type counts, not the type of the function itself.
const one = (v: (() => 1.0) | (() => double)) => match(v, (d: () => 1.0) => "1.0", rest => "double");
console.log(one((): 1.0 => 1.0), one(stored));

// Functions in records and arrays, where the contents decide about another property.
const inRecord = (v: { x: 1; f: F } | { x: 1; f: G }) => match(v, (o: { f: F }) => o.f() + "!", o => o.f() + 1.0);
console.log(inRecord({ x: 1, f }), inRecord({ x: 1, f: g }));
type Sized = { f: G; k: double };
const sum = (l: Sized[]): double => match(l, (e: []) => 0.0, ([o, ...others]: [Sized, ...Sized[]]) => o.f() + o.k + sum(others));
const inArray = (v: { f: F | G; k: string | double }[]) => match(v, (l: Sized[]) => sum(l), rest => rest.length);
console.log(inArray([{ f: g, k: 1.5 }]), inArray([{ f: g, k: 1.5 }, { f, k: 1.5 }]), inArray([{ f: g, k: "k" }]), inArray([]));
const namedInRecord = (v: { f: A; k: string | double }) => match(v, (o: { f: () => string; k: string }) => o.f() + o.k, rest => "other");
console.log(namedInRecord({ f: () => "none", k: "k" }), namedInRecord({ f: name => name, k: "k" }), namedInRecord({ f: () => "none", k: 1.5 }));

// The rest goes to a function whose union has another order.
const reversed = (v: { f: H } | { f: G } | null) => match(v, (n: null) => "null", (o: { f: G }) => o.f() + 1.0, o => o.f());
const restInRecord = (v: { f: F } | { f: G } | { f: H }) => match(v, (o: { f: F }) => o.f(), others => reversed(others));
console.log(restInRecord({ f }), restInRecord({ f: g }), restInRecord({ f: h }));

export {};
