// The playground's introduction shows this program.

const greet = (names: string[]): string => match(names,
    (_: []) => "Nobody is here.",
    ([name]: [string]) => `Hello, ${name}!`,
    ([one, two]: [string, string]) => `Hello, ${one} and ${two}!`,
    ([first, ...others]: [string, ...string[]]) =>
        `Hello, ${first} and ${others.length} others!`);

console.log(greet([]));
console.log(greet(["Ada"]));
console.log(greet(["Ada", "Bob"]));
console.log(greet(["Ada", "Bob", "Cleo"]));
