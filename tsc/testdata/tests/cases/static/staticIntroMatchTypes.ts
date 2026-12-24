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
