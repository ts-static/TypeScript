// Each way in which the parts of a value join in a union, mostly in generic code. The functions need labels there, so that `match`
// calls them in the right way. A wrong label prints F for a G or the other way round.
type F = () => string;
type G = () => bigint;
const f: F = () => "text";
const g: G = () => 1;
const show = (v: F | G | undefined): string => match(v, (x: F) => "F:" + x(), (x: G) => `G:${x()}`, (u: undefined) => "none");
const print = (...texts: string[]): void => console.log(texts);
const id = <T>(x: T): T => x;

// Array literals and spreads
{
    const fs: F[] = [f];
    const gs: G[] = [g];
    const r = [...fs, ...gs];
    print(show(r[0]), show(r[1]));
}
{
    const j = <X, Y>(x: X[], y: Y[]) => [...x, ...y];
    const fs: F[] = [f];
    const gs: G[] = [g];
    const r = j(fs, gs);
    print(show(r[0]), show(r[1]));
}
{
    const j = <X, Y>(x: X[], y: Y[]): (X | Y)[] => [...x, ...y];
    const fs: F[] = [f];
    const gs: G[] = [g];
    const r = j(fs, gs);
    print(show(r[0]), show(r[1]));
}
{
    const c = <X, Y>(t: [X, Y]) => [...t, ...t];
    const r = c<F, G>([f, g]);
    print(show(r[0]), show(r[1]));
}
{
    const c = <T extends (F|G)[]>(t: T) => [...t];
    const t: [F, G] = [f, g];
    const r = c(t);
    print(show(r[0]), show(r[1]));
}
{
    const c = <T extends (F|G)[]>(t: T): T[bigint][] => [...t];
    const t: [F, G] = [f, g];
    const r = c(t);
    print(show(r[0]), show(r[1]));
}
{
    const j = <X, Y>(x: X, y: Y) => [x, y];
    const r = j(f, g);
    print(show(r[0]), show(r[1]));
}
{
    const c = <X, Y>(x: X, y: Y) => [0, 1].map(n => n === 0 ? x : y);
    const d = c(f, g);
    print(show(d[0]), show(d[1]));
}

// Joined tuples
{
    const j = <X extends (F|G)[], Y extends (F|G)[]>(x: X, y: Y): [...X, ...Y] => [...x, ...y];
    const fs: F[] = [f];
    const gs: G[] = [g];
    const r = j(fs, gs);
    print(show(r[0]), show(r[1]));
}
{
    const j = <X extends (F|G)[], Y extends (F|G)[]>(x: X, y: Y): [...X, ...Y] => [...x, ...y];
    const fs: [F] = [f];
    const gs: [G] = [g];
    for (const v of j(fs, gs)) print(show(v));
}
{
    const j = <X extends { h: F|G }[], Y extends { h: F|G }[]>(x: X, y: Y): [...X, ...Y] => [...x, ...y];
    const fs: { h: F }[] = [{ h: f }];
    const gs: { h: G }[] = [{ h: g }];
    const r = j(fs, gs);
    print(show(r[0]?.h), show(r[1]?.h));
}
{
    const j = <X extends (F|G|undefined)[], Y extends (F|G|undefined)[]>(x: X, y: Y): [...X, ...Y] => [...x, ...y];
    const fs: [F?] = [];
    const gs: [G?] = [g];
    const r = j(fs, gs);
    print(show(r[0]));
}
{
    const j = <X, Y>(x: X, y: Y): [X, Y] => [x, y];
    const r = j(f, g);
    const i: bigint = id<bigint>(1);
    print(show(r[i]));
}
{
    const j = <X extends (F|G)[]>(x: X): [...X, G] => [...x, g];
    const fs: F[] = [f];
    const r = j(fs);
    print(show(r[0]), show(r[1]));
}
{
    const j = <X extends (F|G)[], Y extends (F|G)[]>(x: X, y: Y): [...X, ...Y] => [...x, ...y];
    const a: (F|G)[] = [f];
    const b: (G|F)[] = [g];
    const r = j(a, b);
    print(show(r[0]), show(r[1]));
}
{
    const j = <X extends (F|G)[], Y extends (F|G)[]>(x: X, y: Y): [...X, ...Y] => [...x, ...y];
    const k = <X extends (F|G)[]>(x: X): [...X, ...G[]] => j(x, [g] satisfies G[]);
    const fs: F[] = [f];
    const r = k(fs);
    print(show(r[0]), show(r[1]));
}

// Object literals and dictionaries
{
    const c = <X, Y>(k: string, l: string, x: X, y: Y) => ({ [k]: x, [l]: y });
    const d = c("a", "b", f, g);
    print(show(d["a"]), show(d["b"]));
}
{
    const c = <X, Y>(x: X, y: { [key: string]: Y }) => ({ a: x, ...y });
    const d = c<F, G>(f, { b: g });
    print(show(d["a"]), show(d["b"]));
}
{
    const c = <X, Y>(x: { [key: string]: X }, y: { [key: string]: Y }) => ({ ...x, ...y });
    const d = c<F, G>({ a: f }, { b: g });
    print(show(d["a"]), show(d["b"]));
}
{
    const c = <X, Y>(x: X, y: Y) => ({ a: x, b: y });
    const m = c(f, g);
    print(show(m[id<"a"|"b">("b")]));
}
{
    const c = <T extends { a: F; b: G }>(t: T): { [P in keyof T]: T[P] } => ({ ...t });
    const m = c<{a:F;b:G}>({ a: f, b: g });
    print(show(m[id<"a"|"b">("b")]));
}

// `?:`, `??` and `match`
{
    const c = <X, Y>(b: boolean, x: X, y: Y) => b ? x : y;
    print(show(c(id<boolean>(true), f, g)), show(c(id<boolean>(false), f, g)));
}
{
    const c = <X, Y>(b: boolean, x: X, y: Y): Y | X => b ? x : y;
    print(show(c(id<boolean>(true), f, g)), show(c(id<boolean>(false), f, g)));
}
{
    const c = <X, Y>(x: X | undefined, y: Y) => x ?? y;
    print(show(c<F, G>(f, g)), show(c<F, G>(undefined, g)));
}
{
    const c = <X, Y>(b: bigint | string, x: X, y: Y) => match(b, (n: bigint) => x, (s: string) => y);
    print(show(c(1, f, g)), show(c("a", f, g)));
}

// Reads with a key, and rest parameters
{
    const get = <T extends {}, K extends keyof T>(t: T, k: K): T[K] => t[k];
    const o = { a: f, b: g };
    print(show(get<{a: F; b: G}, "a"|"b">(o, "b")));
}
{
    type O = { a: F; b: G };
    const get = <K extends keyof O>(t: O, k: K): O[K] => t[k];
    const o: O = { a: f, b: g };
    print(show(get<"a"|"b">(o, "b")));
}
{
    const o: { a: F; b: G } = { a: f, b: g };
    const k = id<"a"|"b">("b");
    print(show(o[k]));
}
{
    const all = <T extends (F|G)[]>(...v: T): T => v;
    const r = all(f, g);
    const i = id<bigint>(1);
    print(show(r[0]), show(r[i]));
}

// Values that already have labels, or get them from a conversion
{
    const c = <T extends (F|G)[]>(t: T) => { for (const v of t) print(show(v)); };
    c(([g] satisfies G[]));
}
{
    const c = <T extends (F|G)[]>(t: T) => { for (const v of t) print(show(v)); };
    const t: [G, F] = [g, f];
    c(t);
}
{
    const c = <T extends (F|G)[]>(t: T): string => show(t[0]);
    const t: [G] = [g];
    print(c(t));
}
{
    const c = <T extends { v: F|G }>(t: T) => show(t.v);
    print(c<{ v: G }>({ v: g }));
}
{
    const c = <T extends F|G>(t: T) => show(t);
    print(c(g), c(f));
}
{
    const c = <X, Y>(t: [X, Y]): (X|Y)[] => t;
    const r = c<F, G>([f, g]);
    print(show(r[0]), show(r[1]));
}
{
    const c = <T extends (F|G)[]>(t: T): (F|G)[] => t;
    const t: [G, F] = [g, f];
    const r = c(t);
    print(show(r[0]), show(r[1]));
}
{
    const t: [F, G] = [f, g];
    const r: (F|G)[] = t;
    print(show(r[0]), show(r[1]));
}
{
    type R<T> = { v: T };
    const c = <X, Y>(y: R<Y>): R<X>[] | R<Y>[] => [y];
    const r = c<F, G>({ v: g });
    print(show(r[0]?.v));
}
