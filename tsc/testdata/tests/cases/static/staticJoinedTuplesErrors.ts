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
