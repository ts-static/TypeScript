//// [tests/cases/static/staticUnionExclusive.ts] ////

//// [staticUnionExclusive.ts]
// A program whose unions have only exclusive members emits nothing for them: no test, copy or label.

type Circle = { kind: "circle"; radius: double };
type Square = { kind: "square"; side: double; label?: string };
type Shape = Circle | Square;
type Result<T> = { ok: true; value: T } | { ok: false; error: string };
type Input = string | double[] | Shape | ((x: double) => double) | null | undefined;

const area = (shape: Shape): double => shape.kind === "circle" ? shape.radius : shape.side;
const label = ({ kind, ...rest }: Square): string => rest.label ?? kind;
const scale = (shape: Shape): Shape => shape.kind === "circle" ? { ...shape, radius: 2.0 } : { ...shape, side: 2.0 };
const wrap = <T>(value: T): Result<T> => ({ ok: true, value });
const unwrap = <T>(result: Result<T>, other: T): T => result.ok ? result.value : other;

// To another order, a longer union, and inside other values.
const reordered = (shape: Shape): Square | Circle => shape;
const longer = (shape: Shape | undefined): Input => shape;
const inside = (v: { shapes: Shape[]; get: () => Shape }): { shapes: (Square | Circle | null)[]; get: () => Input } => v;
const call = (f: ((x: double) => double) | null): double => f === null ? 0.0 : f(1.0);

const circle: Shape = { kind: "circle", radius: 1.0 };
const square: Square = { kind: "square", side: 1.0 };
console.log(area(circle), label(square), scale(circle), unwrap<Shape>(wrap(circle), square), reordered(square));
const print = (v: Input): void => match(v, (f: (x: double) => double) => {}, rest => console.log(rest));
print(longer(circle));
print(inside({ shapes: [circle, square], get: () => circle }).get());
console.log(call(null), call(x => x));

export {};


//// [staticUnionExclusive.js]
// A program whose unions have only exclusive members emits nothing for them: no test, copy or label.
const area = (shape) => shape.kind === "circle" ? shape.radius : shape.side;
const label = ({ kind, ...rest }) => rest.label ?? kind;
const scale = (shape) => shape.kind === "circle" ? { ...shape, radius: 2.0 } : { ...shape, side: 2.0 };
const wrap = (value) => ({ ok: true, value });
const unwrap = (result, other) => result.ok ? result.value : other;
// To another order, a longer union, and inside other values.
const reordered = (shape) => shape;
const longer = (shape) => shape;
const inside = (v) => v;
const call = (f) => f === null ? 0.0 : f(1.0);
const circle = { kind: "circle", radius: 1.0 };
const square = { kind: "square", side: 1.0 };
console.log(area(circle), label(square), scale(circle), unwrap(wrap(circle), square), reordered(square));
const print = (v) => typeof v === "function" ? ((f) => { })(v) : (rest => console.log(rest))(v);
print(longer(circle));
print(inside({ shapes: [circle, square], get: () => circle }).get());
console.log(call(null), call(x => x));
export {};
