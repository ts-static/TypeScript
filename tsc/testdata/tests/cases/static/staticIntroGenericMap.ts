// The playground's introduction shows this program.

const map = <T, R>(list: T[], change: (value: T) => R): R[] => match(list,
    (_: []) => [],
    ([first, ...rest]: [T, ...T[]]) => [change(first), ...map(rest, change)]);

console.log(map(["Ada", "Bob"], name => `${name}!`));
console.log(map([1.5, 2.5], n => `number ${n}`));
