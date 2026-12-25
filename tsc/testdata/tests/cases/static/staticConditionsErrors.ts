// Only a `boolean` is a condition, or an operand of `!`, `&&` and `||`. JavaScript treats `0n`, `0.0`, `NaN`, `""`, `null` and
// `undefined` as false, and everything else as true, also an `Error`.
type R = { x: double };

// Every place, for every kind of value. `if` is separate, because it narrows what follows.
const string = (v: string, b: boolean) => [v ? 1 : 2, !v, v && b, b && v, v || b, b || v];
const bigint = (v: bigint, b: boolean) => [v ? 1 : 2, !v, v && b, b && v, v || b, b || v];
const double = (v: double, b: boolean) => [v ? 1 : 2, !v, v && b, b && v, v || b, b || v];
const decimal = (v: decimal, b: boolean) => [v ? 1 : 2, !v, v && b, b && v, v || b, b || v];
const record = (v: R, b: boolean) => [v ? 1 : 2, !v, v && b, b && v, v || b, b || v];
const error = (v: Error, b: boolean) => [v ? 1 : 2, !v, v && b, b && v, v || b, b || v];
const optional = (v: boolean | undefined, b: boolean) => [v ? 1 : 2, !v, v && b, b && v, v || b, b || v];
const generic = <T>(v: T, b: boolean) => [v ? 1 : 2, !v, v && b, b && v, v || b, b || v];
const stringIf = (v: string) => { if (v) return 1; return 2; };
const bigintIf = (v: bigint) => { if (v) return 1; return 2; };
const doubleIf = (v: double) => { if (v) return 1; return 2; };
const decimalIf = (v: decimal) => { if (v) return 1; return 2; };
const recordIf = (v: R) => { if (v) return 1; return 2; };
const errorIf = (v: Error) => { if (v) return 1; return 2; };
const optionalIf = (v: boolean | undefined) => { if (v) return 1; return 2; };
const genericIf = <T>(v: T) => { if (v) return 1; return 2; };

// Programs that hide a mistake.
const show = (result: string | Error): string => result ? "ok" : "failed";
const port = (n: bigint | undefined): bigint => n || 8080;
const notANumber: 0.0 | "x" = (0.0 / 0.0) && "x";
const choose = (v: string | undefined) => v ? 1 : 2;

// Other types.
const orUndefined = <T extends boolean>(v: T | undefined) => v ? 1 : 2;
const orString = <T extends boolean | string>(v: T) => v ? 1 : 2;
const property = <T extends { ok?: boolean }>(v: T) => v.ok ? 1 : 2;
const chained = (v: { ok: boolean } | undefined) => v?.ok ? 1 : 2;
const isPositive = (n: bigint): boolean => n > 0;
const uncalled = isPositive ? 1 : 2;
const literals = [0 ? 1 : 2, 1 ? 1 : 2, "" ? 1 : 2, null ? 1 : 2, undefined ? 1 : 2, {} ? 1 : 2, [] ? 1 : 2, (() => true) ? 1 : 2];
const nothing = (f: () => void) => f() ? 1 : 2;

// Only the operand that is wrong is reported, also inside of other operators and parentheses.
const nested = (s: string, b: boolean) => !(b && (s || b)) ? 1 : 2;
const chain = (s: string, b: boolean) => { if (b && s && b || (s)) return 1; return 2; };

// A `T extends boolean` can be `false`.
const kept = <T extends boolean>(t: T, u: true): true => t && u;
