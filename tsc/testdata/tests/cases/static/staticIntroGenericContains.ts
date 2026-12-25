// The playground's introduction shows this program.

const contains = <T extends Data>(list: T[], value: T): boolean => match(list,
    (_: []) => false,
    ([first, ...rest]: [T, ...T[]]) => first === value ? true : contains(rest, value));

console.log(contains(["Ada", "Bob"], "Bob"));
console.log(contains([{ x: 1.0, y: 2.0 }, { x: 3.0, y: 4.0 }], { x: 3.0, y: 4.0 }));
