//// [tests/cases/static/staticArrayFunctionsErrors.ts] ////

//// [staticArrayFunctionsErrors.ts]
export {};

const xs: double[] = [1.5, 2.5];
const names = ["a", "b"];

// The index and the array are not passed.
xs.map((x, i) => x);
xs.filter((x, i, all) => true);

// Every result is a `boolean`.
names.filter(n => n);

// Only strings can be joined, and always with a separator.
xs.join(", ");
names.join();

// `join` has to be called on its array.
const { join } = names;
join(", ");

// Arrays are immutable, and not every function of JavaScript exists.
names.push("c");

// The functions in the arrays would need labels to tell them apart.
const either = (v: (() => string)[] | ((name: string) => string)[]) => v.map(e => 1.5);

// A record's function can't stand in for the `this` of `join`.
type Joined = string[] | { join: (separator: string) => string };
const joined = (v: Joined) => v.join("+");


//// [staticArrayFunctionsErrors.js]
const xs = [1.5, 2.5];
const names = ["a", "b"];
// The index and the array are not passed.
xs.map((x, i) => x);
xs.filter((x, i, all) => true);
// Every result is a `boolean`.
names.filter(n => n);
// Only strings can be joined, and always with a separator.
xs.join(", ");
names.join();
// `join` has to be called on its array.
const { join } = __convert_1(names);
join(", ");
// Arrays are immutable, and not every function of JavaScript exists.
names.push("c");
// The functions in the arrays would need labels to tell them apart.
const either = (v) => v.map(e => 1.5);
const joined = (v) => v.join("+");
function __convert_1(v) {
    return { join: __bind_1(v, "join") };
}
function __bind_1(v, name) {
    const f = v?.[name];
    return f === void 0 || Object.hasOwn(v, name) ? f : f.bind(v);
}
export {};
