// A generic function is emitted once if every type argument gives the same answers.

const test = <T>(v: T): string => match(v, (s: string) => s, (o: { x: double }) => "x", rest => "other");
console.log(test("s"), test(1.5), test({ x: 1.5 }), test([]));

const deep = <T>(v: T, n: bigint): string => n === 0 ? test(v) : deep({ inner: v }, n - 1);
console.log(deep("s", 2));

const f = () => "f";
const isF = <T>(v: T): string => match(v, (f: () => string) => f(), rest => "other");
console.log(isF(1.5), isF("s"), isF([1.5]));

const id = <T>(v: T): T => v;
const either = <T, U>(v: T, w: U, b: boolean): T | U => b ? v : w;
console.log(id("s"), id(f)(), either(1.5, "s", true), match(either({ x: 1 }, f, true), (o: { x: bigint }) => o, f => f()));

export {};
