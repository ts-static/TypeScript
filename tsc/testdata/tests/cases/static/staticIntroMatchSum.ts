// The playground's introduction shows this program.

const sum = (numbers: double[]): double => match(numbers,
    (_: []) => 0.0,
    ([first, ...rest]: [double, ...double[]]) => first + sum(rest));

console.log(sum([1.5, 2.5, 3.5]));
