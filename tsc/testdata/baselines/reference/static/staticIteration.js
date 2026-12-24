//// [tests/cases/static/staticIteration.ts] ////

//// [staticIteration.ts]
// Everything that iterates works without `Symbol.iterator` in the program.

for (const n of [1, 2]) console.log(n);
for (const c of "añ😀") console.log(c);
console.log([...[1, 2], ...[3]], [..."añ😀"]);
const [first, ...rest] = [1, 2, 3];
const [letter] = [..."xyz"];
console.log(first, rest, letter);

export {};


//// [staticIteration.js]
// Everything that iterates works without `Symbol.iterator` in the program.
for (const n of [1n, 2n])
    console.log(n);
for (const c of "añ😀")
    console.log(c);
console.log([...[1n, 2n], ...[3n]], [..."añ😀"]);
const [first, ...rest] = [1n, 2n, 3n];
const [letter] = [..."xyz"];
console.log(first, rest, letter);
export {};
