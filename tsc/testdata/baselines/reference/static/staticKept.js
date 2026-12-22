//// [tests/cases/static/staticKept.ts] ////

//// [staticKept.ts]
// Features that look like removed ones, but are sound.

const point = { x: 1, tags: ["a", "b"] } as const;
const checked = { x: 1 } satisfies { x: number };
const both = ["a", 1] as const satisfies readonly [string, number];

for (const tag of point.tags) {
    if (tag === "b") break;
    console.log(tag);
}

interface Named { name: string; }
interface Named { age?: number; }
type Person = Named & { id: number };
const person: Person = { name: "Ada", id: 1 };
const keys = <T extends { [key: string]: number }, K extends keyof T & string>(v: T, k: K): T[K] => v[k];
const describe = (v: string | number | undefined): string =>
    typeof v === "string" ? v : v === undefined || v !== 1 ? "other" : "one";

console.log(point, checked, both, person, keys({ a: 1 }, "a"), describe("s"), describe(1), !true, -1);
throw "stopped";
export {};


//// [staticKept.js]
// Features that look like removed ones, but are sound.
const point = { x: 1, tags: ["a", "b"] };
const checked = { x: 1 };
const both = ["a", 1];
for (const tag of point.tags) {
    if (tag === "b")
        break;
    console.log(tag);
}
const person = { name: "Ada", id: 1 };
const keys = (v, k) => v[k];
const describe = (v) => typeof v === "string" ? v : v === undefined || v !== 1 ? "other" : "one";
console.log(point, checked, both, person, keys({ a: 1 }, "a"), describe("s"), describe(1), !true, -1);
throw "stopped";
export {};
