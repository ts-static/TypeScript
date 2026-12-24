//// [tests/cases/static/staticIntroMatchSum.ts] ////

//// [staticIntroMatchSum.ts]
// The playground's introduction shows this program.

const sum = (numbers: double[]): double => match(numbers,
    (_: []) => 0.0,
    ([first, ...rest]: [double, ...double[]]) => first + sum(rest));

console.log(sum([1.5, 2.5, 3.5]));


//// [staticIntroMatchSum.js]
// The playground's introduction shows this program.
const sum = (numbers) => numbers.length <= 0 ? ((_) => 0.0)(numbers) : (([first, ...rest]) => first + sum(rest))(numbers);
console.log(sum([1.5, 2.5, 3.5]));
export {};
