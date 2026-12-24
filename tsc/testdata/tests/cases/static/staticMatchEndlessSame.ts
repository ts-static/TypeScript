// The parts of these types never end, but every value of a type fits this type.

type N<T> = { v: T; n?: N<T[]> };

const same = (x: N<double> | string) => match(x, (m: N<double>) => "N", rest => "rest");
console.log(same({ v: 1.0 }), same("a"));

const covered = (x: N<double> | string) => match(x, (s: string) => null, (m: N<double>) => m);
console.log(covered({ v: 1.0, n: { v: [2.0] } })?.n?.v, covered("a")?.v);

const unchanged = (x: N<double> | string) => match(x, (s: string) => null, rest => rest);
console.log(unchanged({ v: 1.0, n: { v: [2.0] } })?.n?.v, unchanged("a")?.v);

// One property is enough to tell these apart.
const byProperty = (x: N<double> | N<string>) => match(x, (m: N<double>) => "double", rest => "string");
console.log(byProperty({ v: 1.0 }), byProperty({ v: "a" }));

const generic = <T>(x: { a: N<T> } | { a: string }) => match(x, (m: { a: N<T> }) => "N", rest => "rest");
console.log(generic<double>({ a: { v: 1.0 } }), generic<double>({ a: "" }));

export {};
