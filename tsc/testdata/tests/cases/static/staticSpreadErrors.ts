// @static: true

// JavaScript copies the elements, but not the `length` that the type would have.
const xs: double[] = [1.5];
const e = { ...xs };
const n: bigint = e.length;
console.log(n);

const a = (v: readonly string[]) => ({ x: 1.5, ...v });
const b = (v: [double, string]) => ({ ...v, x: 1.5 });
const c = (v: readonly [double, string?]) => ({ ...v });
const d = () => ({ ...[1.5, 2.5] });
const f = (v: double[] & { x: string }) => ({ ...v });

// Unions.
const g = (v: double[] | undefined) => ({ ...v });
const h = (v: double[] | { x: double }) => ({ ...v });
const i = (v: { x: double } | [string] | null) => ({ ...v });
const j = (v: boolean) => ({ ...(v ? xs : {}) });
const k = (v: boolean) => ({ ...(v ? xs : undefined) });
const l = <T>(v: T | double[]) => ({ ...v });

// Interfaces that extend an array.
interface List<T> extends Array<T> {}
interface Pair extends List<double> {}
const m = (v: List<string>) => ({ ...v });
const s = (v: Pair | undefined) => ({ ...v });

// Each spread is reported.
const o = { ...xs, ...{ ...xs } };

// These already have another error.
const q = { ..."abc" };
const r = (v: double[]): void => { ({ ...v } = xs); };
