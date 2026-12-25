// @static: true

// These values can be equal, because `k` can be missing and the lists can be empty. So `===` would show whether both contain the
// same function.
type Text = string;
type Run = () => double;
const a = (p: Text | [{ k?: double; run: Run }, 2], q: Text | [{ run: Run }, 2]): boolean => p === q;
const b = (p: Text | { list: string[]; run: Run }, q: Text | { list: boolean[]; run: Run }): boolean => p === q;
const c = <T>(p: Text | [{ k: undefined; v: T }], q: Text | [{ v: T }]): boolean => p === q;

// These are never equal, so the function doesn't matter.
const d = (p: Text | { kind: "a"; run: Run }, q: Text | { kind: "b"; run: Run }): boolean => p === q;
const e = (p: Text | [{ k: double; run: Run }], q: Text | [{ run: Run }]): boolean => p === q;
const f = (p: { k: double; run: Run }, q: { run: Run }): boolean => p === q;

// Both sides can have a function at the same place, also if one of them is a dictionary.
const g = (p: { k?: double; run?: Run }, q: { run?: Run }): boolean => p === q;
const h = (p: { [key: string]: Run }, q: { run?: Run; stop: Run }): boolean => p === q;
const i = (p: { [key: string]: Run | string }, q: { k: string; run?: Run }): boolean => p === q;
const j = <T>(p: { k?: double; v?: T }, q: { [key: string]: T }): boolean => p === q;

// The known key of the dictionary always has a value, and so does the property that the keys of the dictionary don't match.
const k = (p: { a: string; [key: string]: string }, q: { b?: string }): boolean => p === q;
const l = (p: { [key: `data-${string}`]: string }, q: { id: string }): boolean => p === q;

// The constraint rules out `undefined`.
const m = <T extends Data & { x: double }>(p: { k: string; v: T }, q: { k: string }): boolean => p === q;
const n = <T extends string>(p: { k: string; v: T }, q: { k: string }): boolean => p === q;

// Two lists or dictionaries whose elements are never equal are only equal if both are empty.
const o = (p: { k?: double; list: string[] }, q: { list: boolean[] }): boolean => p === q;
const p = (p: { [key: string]: string }, q: { [key: string]: double }): boolean => p === q;
