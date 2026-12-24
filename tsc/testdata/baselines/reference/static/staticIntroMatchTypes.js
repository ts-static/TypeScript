//// [tests/cases/static/staticIntroMatchTypes.ts] ////

//// [staticIntroMatchTypes.ts]
// The playground's introduction shows this program.

const describe = (input: string | double | double[]): string => match(input,
    (text: string) => `the text "${text}"`,
    ([only]: [double]) => `a list with only ${only}`,
    (list: double[]) => `a list of ${list.length} numbers`,
    rest => `the number ${rest}`);

console.log(describe("hello"));
console.log(describe([1.5]));
console.log(describe([1.5, 2.5, 3.5]));
console.log(describe(0.5));


//// [staticIntroMatchTypes.js]
// The playground's introduction shows this program.
const describe = (input) => typeof input === "string" ? ((text) => `the text "${text}"`)(input) : Array.isArray(input) && input.length > 0 && input.length <= 1 ? (([only]) => `a list with only ${only}`)(input) : Array.isArray(input) ? ((list) => `a list of ${BigInt(list.length)} numbers`)(input) : (rest => `the number ${rest}`)(input);
console.log(describe("hello"));
console.log(describe([1.5]));
console.log(describe([1.5, 2.5, 3.5]));
console.log(describe(0.5));
export {};
