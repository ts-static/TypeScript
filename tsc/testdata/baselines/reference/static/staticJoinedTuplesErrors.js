//// [tests/cases/static/staticJoinedTuplesErrors.ts] ////

//// [staticJoinedTuplesErrors.ts]
// A function has one label, so an error says if none is right.
type F = () => string;
type G = () => bigint;
type H = () => double;
const three = (a: [F?], b: [G?], c: [H?]) => [...a, ...b, ...c] as const; // An `H` is the third of `F | G | H`, but the second of `G | H`.
type Parts = (F | G | H | undefined)[];
const join = <X extends Parts, Y extends Parts>(x: X, y: Y): [...X, ...Y] => [...x, ...y];
const joined = join<[F?], [G, H?]>([], [() => 1]);

// A function that joins functions has versions, so it can't be stored or passed while it is generic.
const tools = { join };
const curried = <X extends Parts>(x: X) => <Y extends Parts>(y: Y): [...X, ...Y] => [...x, ...y];
const tools2 = { append: <X extends Parts, T>(x: X, t: T): [...X, T] => [...x, t] };

// The same function would be called with labels of different unions.
const all = <T extends Parts>(...v: T): T => v;
const fs: [F?] = [];
const gs: [G?] = [];
const hs: [H?] = [];
all(...fs, ...gs, ...hs);


//// [staticJoinedTuplesErrors.js]
const three = (a, b, c) => [...__convert_1(a), ...b, ...c]; // An `H` is the third of `F | G | H`, but the second of `G | H`.
const join = (x, y) => [...x, ...y];
const join_1 = (x, y) => [...__convert_2(x), ...y];
const joined = join_1([], [() => 1n]);
// A function that joins functions has versions, so it can't be stored or passed while it is generic.
const tools = { join };
const curried = () => { };
const tools2 = { append: (x, t) => [...x, t] };
// The same function would be called with labels of different unions.
const all = (...v) => v;
const fs = [];
const gs = [];
const hs = [];
all(...__convert_3(fs), ...gs, ...hs);
function __convert_1(v) {
    return v.map((e, i) => i === 0 ? __label_1(e, 0) : e);
}
function __label_1(f, label) {
    const original = f.original ?? f;
    return Object.defineProperties((...a) => original(...a), { label: { value: label }, original: { value: original } });
}
function __convert_2(v) {
    return v.map((e, i) => i === 0 ? __label_1(e, 0) : e);
}
function __convert_3(v) {
    return v.map((e, i) => i === 0 ? __label_1(e, 0) : e);
}
export {};
