// A parameter that takes its value from the rest parameter of a function type can be missing, so it has to accept `undefined`.
type V = { v: string };
type F = (...r: string[]) => string;

// A parameter with a type annotation
const e1: (...r: string[]) => V = (x: string, y: string) => ({ v: y });
const e2: F = (x, y) => y;
const e3: (x: string, ...r: string[]) => V = (x: string, y: string) => ({ v: y });
const e4: F = <T extends string>(x: T): T => x;
const e5: (...r: string[]) => string[] = <T>(x: T, y: T): T[] => [x, y];
const e6: (...r: { a: string }[]) => string = ({ a }) => a;
const e7: F = (x: string, ...r: string[]) => x;
const e8: F = (...r: [string, ...string[]]) => r[0];
const e9: (...r: [string, ...string[]]) => string = (x, y) => y;
const e10: (...r: [string, ...string[]]) => string = (x: string, y: string) => y;
const e11: F = (...r: [string]) => r[0];
const e12: (f: (x: string) => string) => string = (g: F) => g();
const e13 = <T extends string[]>(): ((...r: T) => string) => (x: string) => x;
const e14 = <T extends string[]>(): ((x: string, ...r: T) => string) => (x: string, y: string) => y;
const e15 = <T extends string[]>(): ((...r: T) => string) => (x) => x;
const call = (f: F): string => f();
const e16 = call(x => x);
const e17 = call((x: string) => x);
const e18: { f: F }[] = [{ f: (x: string) => x }];
const e19: (...r: [string?, ...string[]]) => string = (x, y) => y;
const e20: (...r: [string, ...string[], bigint]) => string = (x, y) => "";
const e21: (...r: { f: string[] }[]) => string[] = (r: { f: string[] }) => r.f;
const e22: (...r: ((x: string) => string)[]) => string = (f: (x: string) => string) => f("x");
type Handles<H> = H extends F ? "yes" : "no";
const e23: Handles<(x: string) => string> = "yes";
const needs = <H extends F>(h: H): string => h();
const e24 = needs((x: string): string => x);
export {};
