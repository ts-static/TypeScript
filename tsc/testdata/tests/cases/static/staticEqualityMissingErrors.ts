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
