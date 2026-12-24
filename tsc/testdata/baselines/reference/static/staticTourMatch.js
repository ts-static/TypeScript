//// [tests/cases/static/staticTourMatch.ts] ////

//// [staticTourMatch.ts]
// The playground's tour shows this program in its chapter about `match`.

type Shape =
    | { kind: "circle"; radius: double }
    | { kind: "square"; side: double };

const area = (shape: Shape): double => match(shape,
    ({ radius }) => 3.14 * radius * radius,
    ({ side }) => side * side);

console.log(area({ kind: "circle", radius: 2.0 }));
console.log(area({ kind: "square", side: 3.0 }));

type Input = string | double | double[];

const describe = (input: Input): string => match(input,
    (text: string) => `the text "${text}"`,
    ([only]: [double]) => `a list with only ${only}`,
    (list: double[]) => `a list of ${list.length} numbers`,
    rest => `the number ${rest}`);

console.log(describe("hello"));
console.log(describe([1.5]));
console.log(describe([1.5, 2.5, 3.5]));
console.log(describe(0.5));


//// [staticTourMatch.js]
// The playground's tour shows this program in its chapter about `match`.
const area = (shape) => shape.kind === "circle" ? (({ radius }) => 3.14 * radius * radius)(shape) : (({ side }) => side * side)(shape);
console.log(area({ kind: "circle", radius: 2.0 }));
console.log(area({ kind: "square", side: 3.0 }));
const describe = (input) => typeof input === "string" ? ((text) => `the text "${text}"`)(input) : Array.isArray(input) && input.length > 0 && input.length <= 1 ? (([only]) => `a list with only ${only}`)(input) : Array.isArray(input) ? ((list) => `a list of ${BigInt(list.length)} numbers`)(input) : (rest => `the number ${rest}`)(input);
console.log(describe("hello"));
console.log(describe([1.5]));
console.log(describe([1.5, 2.5, 3.5]));
console.log(describe(0.5));
export {};
