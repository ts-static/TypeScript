// The compiler knows that `[]` is empty.

// @module: esnext

export {};

const empty = [];
const state = { items: [] };

const required: [string] = empty;
const notEmpty: { items: [string, ...string[]] } = state;
const first = empty[0];
const inRecord = state.items[0];
const unreachable = match(empty, (_: []) => 1, (list: bigint[]) => 2);
const neverFits = match(empty, ([first, ...rest]: [string, ...string[]]) => 1, (_: []) => 2);
const never = state === { items: ["x"] };
const other: string[] = match(empty, (_: []) => [1]);

// `[]` isn't widened, so later elements need a type argument.
const fold = <T, R>(values: T[], start: R, f: (result: R, value: T) => R): R =>
    match(values, ([first, ...rest]: [T, ...T[]]) => fold(rest, f(start, first), f), _ => start);
const list = fold([1, 2], [], (list, n) => [...list, n]);
const constrained = <T extends [string, ...string[]]>(value: T): T => value;
const result = constrained([]);
