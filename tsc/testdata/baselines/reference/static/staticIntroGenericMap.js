//// [tests/cases/static/staticIntroGenericMap.ts] ////

//// [staticIntroGenericMap.ts]
// The playground's introduction shows this program.

const map = <T, R>(list: T[], change: (value: T) => R): R[] => match(list,
    (_: []) => [],
    ([first, ...rest]: [T, ...T[]]) => [change(first), ...map(rest, change)]);

console.log(map(["Ada", "Bob"], name => `${name}!`));
console.log(map([1.5, 2.5], n => `number ${n}`));


//// [staticIntroGenericMap.js]
// The playground's introduction shows this program.
const map = (list, change) => list.length <= 0 ? ((_) => [])(list) : (([first, ...rest]) => [change(first), ...map(rest, change)])(list);
console.log(map(["Ada", "Bob"], name => `${name}!`));
console.log(map([1.5, 2.5], n => `number ${n}`));
export {};
