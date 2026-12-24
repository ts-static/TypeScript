//// [tests/cases/static/staticKept.ts] ////

//// [staticKept.ts]
// Features that look like removed ones, but are sound.

const point = { x: 1.0, tags: ["a", "b"] } as const;
const checked = { x: 1.0 } satisfies { x: double };
const both = ["a", 1.0] as const satisfies readonly [string, double];

for (const tag of point.tags) {
    if (tag === "b") break;
    console.log(tag);
}

interface Named { name: string; }
interface Named { age?: double; }
type Person = Named & { id: double };
const person: Person = { name: "Ada", id: 1.0 };
const keys = <T extends { [key: string]: double }, K extends keyof T & string>(v: T, k: K): T[K] => v[k];
const describe = (v: string | double | undefined): string =>
    match(v, (s: string) => s, rest => rest === undefined || rest !== 1.0 ? "other" : "one");

console.log(point, checked, both, person, keys({ a: 1.0 }, "a"), describe("s"), describe(1.0), !true, -1.0);
throw "stopped";
export {};


//// [staticKept.js]
// Features that look like removed ones, but are sound.
const point = { x: 1.0, tags: ["a", "b"] };
const checked = { x: 1.0 };
const both = ["a", 1.0];
for (const tag of point.tags) {
    if (tag === "b")
        break;
    console.log(tag);
}
const person = { name: "Ada", id: 1.0 };
const keys = (v, k) => __get_1(v, k);
const describe = (v) => typeof v === "string" ? ((s) => s)(v) : (rest => rest === undefined || rest !== 1.0 ? "other" : "one")(v);
console.log(point, checked, both, person, keys({ a: 1.0 }, "a"), describe("s"), describe(1.0), !true, -1.0);
throw "stopped";
function __get_1(v, name) {
    const p = v?.[name];
    return p === void 0 || Object.hasOwn(v, name) || Object.getPrototypeOf(v) !== Object.prototype ? p : void 0;
}
export {};
