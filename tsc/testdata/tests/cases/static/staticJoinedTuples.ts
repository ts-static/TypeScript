// The parts of a tuple literal get the labels of the unions at the places where they end up. In generic code, the type arguments
// decide about the places.
type F = () => string;
type G = () => bigint;
type H = () => double;
type A = F | G | H;
type U = A | undefined;
const f: F = () => "text";
const g: G = () => 1;
const h: H = () => 1.5;
const show = (v: U): string => match(v, (x: F) => "F:" + x(), (x: G) => `G:${x()}`, (x: H) => `H:${x()}`, (u: undefined) => "none");
const print = (vs: U[]): void => console.log(vs.map(show));

const fs: F[] = [f];
const gs: G[] = [g];
const hs: H[] = [h];

// Arrays, and tuples with fixed, optional and rest elements
const join = <X extends U[], Y extends U[]>(x: X, y: Y): [...X, ...Y] => [...x, ...y];
print(join(fs, gs));
print(join<[F], G[]>([f], gs));
print(join<[F, G], [H]>([f, g], [h]));
print(join<[F?], [G?]>([], [g]));
print(join<[F?], [G?]>([f], [g]));
const [first, second] = join<[F, ...G[]], [H]>([f, g], [h]);
print([first, second]);
const three = <X extends A[], Y extends A[], Z extends A[]>(x: X, y: Y, z: Z): [...X, ...Y, ...Z] => [...x, ...y, ...z];
print(three(fs, gs, hs));
print(three(hs, gs, fs));
print(three([f], [g], hs));
const end = <X extends A[], T>(x: X, t: T): [...X, T] => [...x, t];
for (const v of end(fs, g)) print([v]);
print(end<[F | G], H>([g], h));

// A spread of texts moves functions to other places, too.
const after = <X extends A[]>(names: [string?], x: X) => [...names, ...x] as const;
const moved = after<[F, G]>([], [f, g]);
const showAny = (v: string | U): string => match(v, (s: string) => s, rest => show(rest));
console.log(showAny(moved[0]), showAny(moved[1]), showAny(after<[F, G]>(["a"], [f, g])[1]));

// Unions of tuples
const either = <X extends [F] | [G, F]>(x: X, ys: G[]) => [...x, ...ys] as const;
print([...either<[F] | [G, F]>([g, f], [g])]);
print([...either<[F]>([f], [g])]);

// Functions inside of records
const records = <X extends { v: A }[], Y extends { v: A }[]>(x: X, y: Y): [...X, ...Y] => [...x, ...y];
const vf: { v: F }[] = [{ v: f }];
const vg: { v: G }[] = [{ v: g }];
print(records(vf, vg).map(r => r.v));

// Without type parameters
const optional = (a: [F?], b: [G?]) => [...a, ...b] as const;
print([...optional([], [g])]);
print([...optional([f], [g])]);
const rest = (a: [F, ...F[]], b: G[]): [F, ...(F | G)[]] => [...a, ...b];
print(rest([f, f], [g]));
const mixed = <T>(a: [T?], b: [F?]) => [...a, ...b] as const;
print([mixed<G>([], [f])[0], mixed<G>([g], [f])[0]]);

// `??`, also for a type parameter that includes `undefined`
const either1 = <X, Y>(x: X | undefined, y: Y) => x ?? y;
print([either1<F, G>(f, g), either1<F, G>(undefined, g), either1<G, F>(g, f), either1<F | G, H>(g, h)]);
const either2 = <X>(x: X, y: G) => x ?? y;
print([either2<F | undefined>(f, g), either2<F | undefined>(undefined, g)]);

// Rest parameters
const all = <T extends U[]>(...v: T): T => v;
print(all(...fs, ...gs));
const pass = <X extends U[], Y extends U[]>(x: X, y: Y): [...X, ...Y] => all(...x, ...y);
print(pass(fs, gs));
print(pass<[F, G], H[]>([f, g], hs));

// Without functions in the constraint, one version is enough, so the function can be stored.
const texts = <X extends (string | bigint)[], Y extends (string | bigint)[]>(x: X, y: Y): [...X, ...Y] => [...x, ...y];
const tools = { texts };
const strings: string[] = ["a"];
console.log(tools.texts(strings, [1, 2]));
