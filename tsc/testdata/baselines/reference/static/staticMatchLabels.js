//// [tests/cases/static/staticMatchLabels.ts] ////

//// [staticMatchLabels.ts]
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


//// [staticMatchLabels.js]
// Functions fit by their current type. Where only this type tells two members apart, the test looks at the label.
const f = () => "f";
const g = () => 1.5;
const h = () => true;
const call = (v) => v.label === 0 ? ((s) => s() + "!")(v) : (d => d() + 1.0)(v);
console.log(call(__label_1(f, 0)), call(__label_1(g, 1)));
const stored = () => 1.0;
const fits = (v) => v.label === 1 ? ((d) => d())(v) : (rest => "other")(v);
console.log(fits(__label_1(stored, 1)), fits(__label_1(f, 0)));
// The handler for the rest may need other labels.
const rest = (v) => v.label === 0 ? ((s) => s())(v) : (others => again(others))(__convert_1(v));
const again = (v) => v.label === 1 ? ((b) => b())(v) : (d => d())(v);
console.log(rest(__label_1(f, 0)), rest(__label_1(g, 1)), rest(__label_1(h, 2)));
const two = (v) => v.label === 1 || v.label === 2 ? ((gh) => again(__convert_2(gh)))(__convert_3(v)) : (s => s())(v);
console.log(two(__label_1(f, 0)), two(__label_1(g, 1)), two(__label_1(h, 2)));
// The results get labels too.
const results = (v) => typeof v === "string" ? __label_1(((s) => f)(v), 0) : __label_1((d => g)(v), 1);
console.log(call(results("s")), call(results(1.0)));
const named = (v) => v.label === 0 ? ((none) => none())(v) : (one => one("name"))(v);
console.log(named(__label_1(() => "none", 0)), named(__label_1(name => name, 1)));
const both = (v) => ((one) => one("name"))(v);
console.log(both(__label_1(() => "none", 0)), both(__label_1(name => name, 1)));
function __label_1(f, label) {
    const original = f.original ?? f;
    return Object.defineProperties((...a) => original(...a), { label: { value: label }, original: { value: original } });
}
function __convert_1(v) {
    return v.label === 1 ? __label_1(v, 0) : __label_1(v, 1);
}
function __convert_2(v) {
    return v.label === 0 ? __label_1(v, 1) : __label_1(v, 0);
}
function __convert_3(v) {
    return v.label === 1 ? v : __label_1(v, 0);
}
export {};
