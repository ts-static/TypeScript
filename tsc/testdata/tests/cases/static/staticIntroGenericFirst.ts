// The playground's introduction shows this program.

const first = <T>(list: T[]): T | undefined => match(list,
    ([value]: [T, ...T[]]) => value,
    _ => undefined);

console.log(first(["Ada", "Bob"]));
console.log(first([1.5, 2.5]));
console.log(first<string>([]));
