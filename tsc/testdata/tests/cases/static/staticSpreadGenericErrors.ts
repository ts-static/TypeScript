// A type parameter can stand for a string or an array, and can have properties that nobody mentions.

interface X { x: 1; }

// The constraint doesn't prove that the value is a record.
const a = <T>(v: T): T => ({ ...v });
const b = <T extends double[]>(v: T): T => ({ ...v });
const c = <T extends {}>(v: T) => ({ ...v, y: 2.0 });
const d = <T extends X | string[]>(v: T) => ({ ...v });
const e = <T>(v: T, b: boolean) => ({ ...(b ? v : { x: 1 }) });
const f = <T, U extends T>(v: U) => ({ ...v });
const g = <T extends { length: bigint }>(v: T) => ({ ...v });
const h = <T extends X & { [key: string]: 1 }>(v: T) => ({ ...v, y: 2.0 });
const i = <T>({ ...r }: T): T => r;
const j = <T>(v: T) => { const { ...r } = v; return r; };
const k = <T extends { a: string[] }, K extends "a">(v: T[K]) => ({ ...v });

// The type argument can have the same property.
const l = <T extends X>(v: T) => ({ y: 2.0, ...v });
const m = <T extends X, U extends X>(v: T, w: U) => ({ ...v, ...w });
const n = <T extends X>(v: T) => ({ ...{ y: 2.0 }, z: 1, ...v, w: 2 });

// The old value may remain.
const o = <T extends X>(v: T, w: { y?: double }) => ({ ...v, ...w });
const p = <T extends X>(v: T, w: { [key: string]: double }) => ({ ...v, ...w });
const q = <T extends X>(v: T, w: { y: double } | undefined) => ({ ...v, ...w });
const r = <T extends X>(v: T, k: string) => ({ ...v, [k]: 1 });

// The new property isn't one of T.
const s = <T extends { x: double }>(v: T): T => ({ ...v, x: 2.0 });
const t = <T extends X>(v: T) => ({ ...v, y: 2.0 });
const u: string = t({ x: 1, y: "s" }).y;
const w = <T extends { x: 1; y: string }>({ x, ...r }: T): { x: 1 } => r;

// Without `k`, the functions would need labels.
type L = { k: "a"; x: 1; f: () => string } | { k: "b"; x: 1; f: () => double };
const labels = <T extends { k: string }>(v: T) => ({ ...v, k: "c" });
const x = labels<L>({ k: "a", x: 1, f: () => "s" });

// Other properties of a dictionary have the same type.
interface D { x: string; [key: string]: string; }
const y = <T extends { x: string }>(v: T) => ({ ...v, y: 2.0 });
const z = y<D>({ x: "x" });

export {};
