// A hole in an array literal means the same as `undefined`, in its type and in the emitted code. A hole in a pattern skips an element.
const xs = [1, , 2];
const texts: string[] = xs.map(x => "x");
console.log(xs, texts, xs === [1, undefined, 2]);
for (const text of texts) console.log(text === "x");
const names: (string | undefined)[] = [, "b"];
console.log(names, names.filter(name => true).length, [,], [, ,].length, ["a", /* nothing */, "b",]);

// Tuples
const pair: [string | undefined, bigint] = [, 1];
const first: [undefined?, bigint?] = [, 1];
const last: [string, (string | undefined)?] = ["a", ,];
const constant = [, 1] as const;
const same: [undefined, 1] = constant;
console.log(pair, first, last, same, same.length === 2);

// Conversions of the other elements
const doubles: (double | undefined)[] = [1, , 2];
const mixed: [undefined, double] | bigint[] = [, 1];
const inRecord: { values: (double | undefined)[] } = { values: [, 0.5, , 1] };
const wide = { x: 1, y: 2 };
const points: ({ x: bigint } | undefined)[] = [wide, , wide];
const functions: ((() => bigint) | ((name: string) => string) | undefined)[] = [() => 1, , (name: string) => name];
console.log(doubles, mixed, inRecord, points, functions.length);

// Spreads, arguments and generic functions
const collect = (...values: (bigint | undefined)[]): (bigint | undefined)[] => values;
const identity = <T>(value: T): T => value;
const around = <T>(value: T): (T | undefined)[] => [, value, ,];
const version = <T>(value: T | T[]): (T | undefined)[] => match(value, (all: T[]) => [, ...all], (one: T) => [one, ,]);
console.log([...[, 1], , 2], collect(...[, 1]), identity([, 1]), around("a"), version<bigint>(1), version<bigint>([1, 2]));

// Comparisons and `match`
const describe = (values: (string | undefined)[]): string =>
    match(values, ([]: []) => "empty", ([, second]: [undefined, string]) => second, (_: (string | undefined)[]) => "other");
console.log(describe([]), describe([, "b"]), describe(["a", "b"]), names === [, "b"], names === ["a", "b"]);

// Patterns
const [, second, , fourth = "none"] = ["a", "b", "c"];
const [filled = "default", one] = [, 1];
const skip = ([, value]: [string, bigint]): bigint => value;
const skipAll = ([, ,]: string[], [, [, inner]]: [string, [string, string]]): string => inner;
console.log(second, fourth, filled, one, skip(["a", 1]), skipAll([], ["a", ["b", "c"]]));
for (const [, value] of [["a", 1], ["b", 2]] as const) console.log(value);
