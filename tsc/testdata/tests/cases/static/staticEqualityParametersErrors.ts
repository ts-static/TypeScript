// @static: true

// Both sides can stand for a type with functions, so `===` would show whether two functions are the same.

type Run = () => double;
const a = <T, U>(p: string | T, q: string | U): boolean => p === q;
const b = <T>(p: string | T, q: string | Run): boolean => p === q;
const c = <T>(p: string | { run: Run }, q: string | T): boolean => p === q;
const d = <T, U>(p: string | [T], q: string | [U]): boolean => p === q;
const e = <T>(p: string | { value: T }, q: string | { value: Run }): boolean => p === q;
const f = <T, U>(p: T[], q: U[]): boolean => p === q;
const g = <T, U>(p: T, q: U): boolean => p === q;
const h = <T>(p: T, q: Run): boolean => p === q;
const i = <T, U>(p: { value?: T }, q: { value?: U }): boolean => p === q;
const j = <T, U>(p: { value?: T }, q: { [key: string]: U }): boolean => p === q;
const k = <T, U>(p: string | T[], q: string | [U]): boolean => p === q;
const l = <T, U>(p: string | T, q: string | U[]): boolean => p === q;
const m = <T, K extends keyof T, U>(p: string | T[K], q: string | U): boolean => p === q;
const n = <T, U>(p: string | T, q: string | { [K in keyof U]: U[K] }): boolean => p === q;

// The constraint mentions a function, or the type argument can have one that it doesn't mention.
const o = <T, U extends { run: Run }>(p: string | T, q: string | U): boolean => p === q;
const p = <T extends { run: Run }, U extends { run: Run }>(p: string | T, q: string | U): boolean => p === q;
const q = <T extends Run, U extends Run>(p: string | T, q: string | U): boolean => p === q;
const r = <T extends { x: double }, U extends { y: double }>(p: string | T, q: string | U): boolean => p === q;
const s = <T extends { x: double }>(p: string | T, q: string | { x: double; run?: Run }): boolean => p === q;
const t = <T extends string | Run>(p: T, q: string | Run): boolean => p === q;
const u = <T, U extends T>(p: string | T, q: string | U): boolean => p === q;
const v = <T extends { [key: string]: Run }>(p: string | T, q: string | { run: Run }): boolean => p === q;
class Handler {
    constructor(private run: Run) {}
}
const w = <T extends Handler | string>(p: T, q: Handler | string): boolean => p === q;
const x = <T>(p: T | string, q: Handler | string): boolean => p === q;
const y = <T extends {}>(p: string | T, q: string | Run): boolean => p === q;
const z = <T extends {}, U extends Run[]>(p: string | T, q: string | U): boolean => p === q;
