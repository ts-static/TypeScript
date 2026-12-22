// Types that ts-static doesn't have, and values that can't be used as `{}`.

const a: any = 1;
const b: unknown = 1;
const c: object = {};
const d: Function = () => 1;
type Nested = { list: any[]; f: (x: unknown) => object };
const e = <T extends (...values: any[]) => unknown>(f: T): T => f;
interface Callable extends Function {}

const isString = (v: string | double): v is string => true;
function assertString(v: string | double): asserts v is string {}
function assertTrue(v: boolean): asserts v {}

type Text = string & { length: double };
type Brand<T> = T & { brand: "x" };
type BrandedString = Brand<string>;
type BrandedOrNot = Brand<{ x: double } | 1>;
type BrandedObject = Brand<{ x: double }>;
const join = <T, U>(v: T, w: U) => ({ ...v, ...w });
join("abc", { a: 1 });
type Key<T> = keyof T & string;
type Same = "a" & string;

const f: {} = "s";
const g: {} = 1;
const h: {} = [1];
const i: {} = () => 1;
const j: {} = null;
const k: {} = { x: 1 };
const l: Object = "s";

export {};
